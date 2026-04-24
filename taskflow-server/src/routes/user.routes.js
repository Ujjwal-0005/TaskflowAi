import { Router } from 'express'
import { authenticate } from '../middleware/authenticate.js'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { ApiResponse } from '../utils/apiResponse.js'
import User from '../models/User.model.js'

const router = Router()
router.use(authenticate)

router.get('/me', asyncHandler(async (req, res) =>
    res.json(new ApiResponse(200, { user: req.user }))
))

router.patch('/me', asyncHandler(async (req, res) => {
    const allowed = ['name', 'avatar', 'theme', 'timezone', 'isOnboarded', 'preferences']
    const update = Object.fromEntries(
        Object.entries(req.body).filter(([k]) => allowed.includes(k))
    )
    const user = await User.findByIdAndUpdate(req.user._id, update, { new: true })
    res.json(new ApiResponse(200, { user }))
}))

export default router