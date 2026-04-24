import { asyncHandler } from '../middleware/asyncHandler.js'
import { ApiResponse } from '../utils/apiResponse.js'
import { ApiError } from '../utils/apiError.js'
import * as authService from '../services/auth.service.js'
import User from '../models/User.model.js'

const COOKIE_OPTS = {
    httpOnly: true,             // JS cannot read this cookie
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000,   // 7 days in ms
}

export const register = asyncHandler(async (req, res) => {
    const { user, accessToken, refreshToken } = await authService.registerUser(req.body)
    res.cookie('refreshToken', refreshToken, COOKIE_OPTS)
    res.status(201).json(new ApiResponse(201, { user, accessToken }, 'Registered successfully'))
})

export const login = asyncHandler(async (req, res) => {
    const { user, accessToken, refreshToken } = await authService.loginUser(req.body)
    res.cookie('refreshToken', refreshToken, COOKIE_OPTS)
    res.json(new ApiResponse(200, { user, accessToken }, 'Logged in'))
})

export const refresh = asyncHandler(async (req, res) => {
    const token = req.cookies.refreshToken
    if (!token) return res.status(401).json({ message: 'No refresh token' })
    const { accessToken, refreshToken } = await authService.refreshAccessToken(token)
    res.cookie('refreshToken', refreshToken, COOKIE_OPTS)  // rotate cookie too
    res.json(new ApiResponse(200, { accessToken }))
})

export const logout = asyncHandler(async (req, res) => {
    await authService.logoutUser(req.user.id)
    res.clearCookie('refreshToken', COOKIE_OPTS)
    res.json(new ApiResponse(200, null, 'Logged out'))
})

export const getMe = asyncHandler(async (req, res) => {
    res.json(new ApiResponse(200, { user: req.user }))
})

export const changePassword = asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body

    if (!currentPassword || !newPassword) {
        throw new ApiError(400, 'Current and new password are required')
    }

    if (newPassword.length < 8) {
        throw new ApiError(400, 'Password must be at least 8 characters')
    }

    // Get user with password field
    const user = await User.findById(req.user._id).select('+password')
    if (!user) throw new ApiError(404, 'User not found')

    // Verify current password
    const isMatch = await user.comparePassword(currentPassword)
    if (!isMatch) throw new ApiError(401, 'Current password is incorrect')

    // Update to new password
    user.password = newPassword
    await user.save()

    res.json(new ApiResponse(200, null, 'Password changed successfully'))
})