import { getRedis, isRedisAvailable } from '../config/redis.js'

const DEFAULT_TTL = 60 * 5   // 5 minutes

/**
 * Cache-aside pattern:
 * 1. Check Redis — if hit, return cached value
 * 2. If miss, call fetcher(), store result, return it
 */
export async function cacheAside(key, fetcher, ttl = DEFAULT_TTL) {
    if (!isRedisAvailable()) {
        return fetcher()
    }

    const redis = getRedis()
    const cached = await redis.get(key)
    if (cached) return JSON.parse(cached)

    const fresh = await fetcher()
    await redis.setex(key, ttl, JSON.stringify(fresh))
    return fresh
}

// Invalidate all cache keys matching a pattern for this user
export async function invalidateUserCache(userId) {
    if (!isRedisAvailable()) return

    const redis = getRedis()
    const keys = await redis.keys(`tasks:${userId}:*`)
    if (keys.length) await redis.del(...keys)
}

// Single key invalidation
export async function invalidate(key) {
    if (!isRedisAvailable()) return

    await getRedis().del(key)
}