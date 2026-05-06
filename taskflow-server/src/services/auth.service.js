import User from '../models/User.model.js'
import { ApiError } from '../utils/apiError.js'
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt.utils.js'
import { getRedis, isRedisAvailable } from '../config/redis.js'

const REFRESH_TTL = 7 * 24 * 60 * 60   // 7 days in seconds

function requireRedis() {
    if (!isRedisAvailable()) {
        throw new ApiError(503, 'Authentication service temporarily unavailable (Redis offline)')
    }
}

function issueTokens(userId) {
    const payload = { id: userId }
    const accessToken = signAccessToken(payload)
    const refreshToken = signRefreshToken(payload)
    return { accessToken, refreshToken }
}

async function storeRefreshToken(userId, token) {
    requireRedis()

    // Key: refresh:{userId} → token string, TTL matches JWT expiry
    await getRedis().setex(`refresh:${userId}`, REFRESH_TTL, token)
}

export async function registerUser({ name, email, password }) {
    const exists = await User.findOne({ email })
    if (exists) throw new ApiError(409, 'Email already in use')

    const user = await User.create({ name, email, password })
    // password hashed by pre-save hook in the model

    const { accessToken, refreshToken } = issueTokens(user._id)
    await storeRefreshToken(user._id, refreshToken)

    return { user, accessToken, refreshToken }
}

export async function loginUser({ email, password }) {
    // select('+password') overrides the model's select:false
    const user = await User.findOne({ email }).select('+password')
    if (!user) throw new ApiError(401, 'Invalid credentials')

    const match = await user.comparePassword(password)
    if (!match) throw new ApiError(401, 'Invalid credentials')
    // Same error message for both cases — don't leak which one failed

    user.lastActiveAt = new Date()
    await user.save({ validateModifiedOnly: true })

    const { accessToken, refreshToken } = issueTokens(user._id)
    await storeRefreshToken(user._id, refreshToken)

    return { user, accessToken, refreshToken }
}

export async function refreshAccessToken(incomingRefresh) {
    requireRedis()

    let decoded
    try {
        decoded = verifyRefreshToken(incomingRefresh)
    } catch {
        throw new ApiError(401, 'Invalid refresh token')
    }

    // Verify this exact token is stored in Redis (token rotation)
    const stored = await getRedis().get(`refresh:${decoded.id}`)
    if (stored !== incomingRefresh) throw new ApiError(401, 'Refresh token reuse detected')

    // Issue a brand-new pair and overwrite Redis — old token is now invalid
    const { accessToken, refreshToken } = issueTokens(decoded.id)
    await storeRefreshToken(decoded.id, refreshToken)

    return { accessToken, refreshToken }
}

export async function logoutUser(userId) {
    requireRedis()

    // Delete from Redis — token is dead even if JWT hasn't expired yet
    await getRedis().del(`refresh:${userId}`)
}