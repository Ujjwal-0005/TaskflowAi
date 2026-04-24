import { z } from 'zod'

export const createTaskSchema = z.object({
    title: z.string().min(1).max(200),
    description: z.string().max(2000).optional(),
    status: z.enum(['todo', 'in-progress', 'review', 'done']).default('todo'),
    priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
    dueDate: z.string().datetime().optional(),
    tags: z.array(z.string().max(30)).max(10).default([]),
    category: z.string().max(50).default('general'),
    estimatedMinutes: z.number().min(0).optional(),
})

export const updateTaskSchema = createTaskSchema.partial()

export const updateStatusSchema = z.object({
    status: z.enum(['todo', 'in-progress', 'review', 'done']),
})

export const reorderSchema = z.object({
    // Array of { id, order, status } — sent by the frontend after a drag
    tasks: z.array(z.object({
        id: z.string(),
        order: z.number(),
        status: z.enum(['todo', 'in-progress', 'review', 'done']),
    })).min(1).max(200),
})

export const subtaskSchema = z.object({
    title: z.string().min(1).max(200),
})