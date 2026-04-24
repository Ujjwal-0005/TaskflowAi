import { Router } from 'express'
import { z } from 'zod'
import * as aiCtrl from '../controllers/ai.controller.js'
import { authenticate } from '../middleware/authenticate.js'
import { validate } from '../middleware/validate.js'
import rateLimit from 'express-rate-limit'

// AI endpoints are expensive — stricter rate limit than general API
const aiLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, max: 30,
    message: { message: 'AI rate limit reached — try again in an hour' }
})

const breakdownSchema = z.object({
    goal: z.string().min(5).max(500),
    deadline: z.string().datetime().optional(),
    context: z.string().max(300).optional(),
})

const chatSchema = z.object({
    messages: z.array(z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().min(1).max(4000),
    })).min(1).max(20),  // cap conversation history at 20 turns
})

const planSchema = z.object({
    type: z.enum(['day', 'week']).default('day'),
})

const router = Router()
router.use(authenticate, aiLimiter)

router.post('/breakdown', validate(breakdownSchema), aiCtrl.breakdown)
router.post('/schedule', aiCtrl.schedule)
router.post('/chat', validate(chatSchema), aiCtrl.chat)
router.get('/insights', aiCtrl.insights)
router.post('/plan', validate(planSchema), aiCtrl.plan)

export default router