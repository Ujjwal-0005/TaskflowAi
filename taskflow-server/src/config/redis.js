import Redis from 'ioredis'

let redisClient
let redisAvailable = false

function hasRedisUrl() {
    return Boolean(process.env.REDIS_URL && process.env.REDIS_URL.trim())
}

export async function connectRedis() {
    if (!hasRedisUrl()) {
        console.warn('REDIS_URL not configured — continuing without Redis')
        redisClient = null
        redisAvailable = false
        return null
    }

    try {
        redisClient = new Redis(process.env.REDIS_URL, {
            maxRetriesPerRequest: 3,
            lazyConnect: true,
            enableOfflineQueue: false,
        })

        redisClient.on('error', (err) => console.error('Redis error:', err.message || err))
        redisClient.on('connect', () => console.log('Redis connected'))
        redisClient.on('end', () => {
            redisAvailable = false
            console.warn('Redis connection closed')
        })

        await redisClient.connect()
        await redisClient.ping()
        redisAvailable = true
        return redisClient
    } catch (err) {
        redisAvailable = false

        if (redisClient) {
            try {
                redisClient.disconnect()
            } catch {
                // Ignore disconnect cleanup errors.
            }
        }

        redisClient = null
        console.warn(`Redis unavailable at startup: ${err.message || err}`)
        return null
    }
}

// Exported getter — import this wherever you need Redis
export function getRedis() {
    if (!redisClient || !redisAvailable || redisClient.status === 'end') {
        throw new Error('Redis is unavailable')
    }
    return redisClient
}

export function isRedisAvailable() {
    return Boolean(redisClient && redisAvailable && redisClient.status !== 'end')
}