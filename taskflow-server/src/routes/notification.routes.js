import { Router } from 'express'
import * as notificationCtrl from '../controllers/notification.controller.js'
import { authenticate } from '../middleware/authenticate.js'

const router = Router()

router.use(authenticate)

router.get('/tasks', notificationCtrl.getTaskNotifications)
router.get('/unread/count', notificationCtrl.getUnreadCount)
router.patch('/read-all', notificationCtrl.markAllAsRead)
router.get('/', notificationCtrl.getNotifications)
router.patch('/:id/read', notificationCtrl.markAsRead)
router.delete('/:id', notificationCtrl.deleteNotification)
router.delete('/', notificationCtrl.deleteAllNotifications)

export default router
