import 'dotenv/config'
import mongoose from 'mongoose'
import User from './src/models/User.model.js'

async function run() {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/taskflow')
    await User.deleteMany({ email: 'test12345@test.com' })
    try {
        const u = await User.create({ name: 'test', email: 'test12345@test.com', password: 'TestPassword123!' })
        console.log('Success:', u)
    } catch (err) {
        console.error('Error:', err)
    }
    process.exit(0)
}
run()
