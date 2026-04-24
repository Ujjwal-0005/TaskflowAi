import { ApiError } from '../utils/apiError.js'
import { verifyAccessToken } from '../utils/jwt.utils.js'
import { asyncHandler } from './asyncHandler.js'
import User from '../models/User.model.js'

export const authenticate = asyncHandler(async (req, res, next) => {
    const authHeader = req.headers.authorization
    if (!authHeader?.startsWith('Bearer ')) {
        throw new ApiError(401, 'No token provided')
    }

    const token = authHeader.split(' ')[1]
    const decoded = verifyAccessToken(token)   // throws if invalid/expired

    const user = await User.findById(decoded.id).select('-password')
    if (!user) throw new ApiError(401, 'User no longer exists')

    req.user = user   // attach user to every downstream handler
    next()
})