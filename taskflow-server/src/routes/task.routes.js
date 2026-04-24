
import { Router } from 'express'
import * as taskCtrl from '../controllers/task.controller.js'
import { authenticate } from '../middleware/authenticate.js'
import { validate } from '../middleware/validate.js'
import {
    createTaskSchema, updateTaskSchema,
    updateStatusSchema, reorderSchema, subtaskSchema,
} from '../validations/task.schema.js'

const router = Router()

router.use(authenticate)   // all task routes require auth

router.get('/', taskCtrl.getTasks)
router.post('/', validate(createTaskSchema), taskCtrl.createTask)
router.get('/stats', taskCtrl.getTaskStats)  // before /:id or it matches as id
router.get('/weekly', taskCtrl.getWeeklyStats)  // weekly chart data
router.post('/reorder', validate(reorderSchema), taskCtrl.reorderTasks)
router.get('/:id', taskCtrl.getTask)
router.put('/:id', validate(updateTaskSchema), taskCtrl.updateTask)
router.patch('/:id/status', validate(updateStatusSchema), taskCtrl.updateStatus)
router.delete('/:id', taskCtrl.deleteTask)
router.post('/:id/subtasks', validate(subtaskSchema), taskCtrl.addSubtask)
router.patch('/:id/subtasks/:sid', taskCtrl.toggleSubtask)
router.delete('/:id/subtasks/:sid', taskCtrl.removeSubtask)

export default router