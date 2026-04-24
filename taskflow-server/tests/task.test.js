import request from 'supertest'
import app from '../src/app.js'
import mongoose from 'mongoose'
import { connectDB } from '../src/config/db.js'
import { connectRedis } from '../src/config/redis.js'

let token

beforeAll(async () => {
    await connectDB()
    await connectRedis()
    const res = await request(app).post('/api/auth/register')
        .send({ name: 'Tester', email: 'task@test.dev', password: 'Test1234!' })
    token = res.body.data.accessToken
})
afterAll(async () => {
    await mongoose.connection.dropDatabase()
    await mongoose.disconnect()
})

let taskId

describe('Task CRUD', () => {
    it('creates a task', async () => {
        const res = await request(app).post('/api/tasks')
            .set('Authorization', `Bearer ${token}`)
            .send({ title: 'Build TaskFlow AI', priority: 'urgent' })
        expect(res.status).toBe(201)
        taskId = res.body.data._id
    })

    it('lists tasks with pagination', async () => {
        const res = await request(app).get('/api/tasks?page=1&limit=10')
            .set('Authorization', `Bearer ${token}`)
        expect(res.status).toBe(200)
        expect(res.body.data.pagination).toHaveProperty('total')
    })

    it('updates task status', async () => {
        const res = await request(app).patch(`/api/tasks/${taskId}/status`)
            .set('Authorization', `Bearer ${token}`)
            .send({ status: 'in-progress' })
        expect(res.body.data.status).toBe('in-progress')
    })

    it('adds and toggles a subtask', async () => {
        const add = await request(app).post(`/api/tasks/${taskId}/subtasks`)
            .set('Authorization', `Bearer ${token}`)
            .send({ title: 'Write tests' })
        const sid = add.body.data.subtasks[0]._id
        const tog = await request(app).patch(`/api/tasks/${taskId}/subtasks/${sid}`)
            .set('Authorization', `Bearer ${token}`)
        expect(tog.body.data.subtasks[0].isCompleted).toBe(true)
    })

    it('returns stats', async () => {
        const res = await request(app).get('/api/tasks/stats')
            .set('Authorization', `Bearer ${token}`)
        expect(res.body.data).toHaveProperty('overdue')
        expect(res.body.data).toHaveProperty('completedThisWeek')
    })
})