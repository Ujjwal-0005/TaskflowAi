import Redis from 'ioredis'

let redisClient

export async function connectRedis() {
    redisClient = new Redis(process.env.REDIS_URL, {
        maxRetriesPerRequest: 3,
        lazyConnect: true,
    })

    redisClient.on('error', (err) => console.error('Redis error:', err.message))
    redisClient.on('connect', () => console.log('Redis connected'))

    await redisClient.connect()
    return redisClient
}

// Exported getter — import this wherever you need Redis
export function getRedis() {
    if (!redisClient) throw new Error('Redis not initialised — call connectRedis() first')
    return redisClient
}