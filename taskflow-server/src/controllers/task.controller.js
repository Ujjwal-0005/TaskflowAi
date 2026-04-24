import { asyncHandler } from '../middleware/asyncHandler.js'
import { ApiResponse } from '../utils/apiResponse.js'
import * as taskService from '../services/task.service.js'

const uid = (req) => req.user._id   // helper — keeps lines short

export const getTasks = asyncHandler(async (req, res) =>
    res.json(new ApiResponse(200, await taskService.getTasks(uid(req), req.query))))

export const createTask = asyncHandler(async (req, res) =>
    res.status(201).json(new ApiResponse(201, await taskService.createTask(uid(req), req.body), 'Task created')))

export const getTask = asyncHandler(async (req, res) =>
    res.json(new ApiResponse(200, await taskService.getTaskById(uid(req), req.params.id))))

export const updateTask = asyncHandler(async (req, res) =>
    res.json(new ApiResponse(200, await taskService.updateTask(uid(req), req.params.id, req.body))))

export const updateStatus = asyncHandler(async (req, res) =>
    res.json(new ApiResponse(200, await taskService.updateTaskStatus(uid(req), req.params.id, req.body.status))))

export const deleteTask = asyncHandler(async (req, res) =>
    res.json(new ApiResponse(200, null, 'Task archived')))

export const reorderTasks = asyncHandler(async (req, res) => {
    await taskService.reorderTasks(uid(req), req.body.tasks)
    res.json(new ApiResponse(200, null, 'Reordered'))
})

export const addSubtask = asyncHandler(async (req, res) =>
    res.status(201).json(new ApiResponse(201, await taskService.addSubtask(uid(req), req.params.id, req.body.title))))

export const toggleSubtask = asyncHandler(async (req, res) =>
    res.json(new ApiResponse(200, await taskService.toggleSubtask(uid(req), req.params.id, req.params.sid))))

export const removeSubtask = asyncHandler(async (req, res) =>
    res.json(new ApiResponse(200, await taskService.removeSubtask(uid(req), req.params.id, req.params.sid))))

export const getTaskStats = asyncHandler(async (req, res) =>
    res.json(new ApiResponse(200, await taskService.getTaskStats(uid(req)))))

export const getWeeklyStats = asyncHandler(async (req, res) =>
    res.json(new ApiResponse(200, await taskService.getWeeklyStats(uid(req)))))