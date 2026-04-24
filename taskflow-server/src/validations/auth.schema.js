import { z } from 'zod'

export const registerSchema = z.object({
  name: z.string().min(2).max(60),
  email: z.string().email(),
  password: z.string().min(8)
    .regex(/[A-Z]/, 'Need one uppercase')
    .regex(/[0-9]/, 'Need one number'),
})

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

// src/middleware/validate.js — generic Zod middleware factory
export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body)
  if (!result.success) {
    const errors = result.error.errors.map(e => ({
      field: e.path.join('.'), message: e.message
    }))
    return res.status(422).json({ success: false, errors })
  }
  req.body = result.data   // replace with parsed + coerced data
  next()
}
