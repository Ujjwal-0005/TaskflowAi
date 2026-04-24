import mongoose from 'mongoose'

export async function connectDB() {
    mongoose.set('strictQuery', true)

    mongoose.connection.on('disconnected', () =>
        console.warn('MongoDB disconnected — retrying...')
    )

    await mongoose.connect(process.env.MONGO_URI, {
        maxPoolSize: 10,         // reuse connections — don't open a new one per request
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
    })

    console.log('MongoDB connected:', mongoose.connection.host)
}