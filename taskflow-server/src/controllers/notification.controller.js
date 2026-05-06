import { asyncHandler } from '../middleware/asyncHandler.js'
import { ApiResponse } from '../utils/apiResponse.js'
import * as notificationService from '../services/notification.service.js'

const uid = (req) => req.user._id

export const getTaskNotifications = asyncHandler(async (req, res) => {
    const result = await notificationService.getTaskNotifications(uid(req))
    res.json(new ApiResponse(200, result))
})

export const getNotifications = asyncHandler(async (req, res) => {
    const result = await notificationService.getNotifications(uid(req), req.query)
    res.json(new ApiResponse(200, result))
})

export const getUnreadCount = asyncHandler(async (req, res) => {
    const count = await notificationService.getUnreadCount(uid(req))
    res.json(new ApiResponse(200, { count }))
})

export const markAsRead = asyncHandler(async (req, res) => {
    const notification = await notificationService.markAsRead(uid(req), req.params.id)
    res.json(new ApiResponse(200, notification))
})

export const markAllAsRead = asyncHandler(async (req, res) => {
    await notificationService.markAllAsRead(uid(req))
    res.json(new ApiResponse(200, null, 'All notifications marked as read'))
})

export const deleteNotification = asyncHandler(async (req, res) => {
    await notificationService.deleteNotification(uid(req), req.params.id)
    res.json(new ApiResponse(200, null, 'Notification deleted'))
})

export const deleteAllNotifications = asyncHandler(async (req, res) => {
    await notificationService.deleteAllNotifications(uid(req))
    res.json(new ApiResponse(200, null, 'All notifications deleted'))
})
