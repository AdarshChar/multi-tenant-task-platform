import Redis from "ioredis";

export const redis = new Redis(process.env.REDIS_URL || "redis://localhost:6379", {
    maxRetriesPerRequest: 3,
});

redis.on("connect", () => console.log("Connected to Redis! Success!"));
redis.on("error", (err) => console.error("Redis error:", err.message));

module.exports = { redis };