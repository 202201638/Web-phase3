const Redis = require("ioredis");

let sharedClient;

/**
 * Shared Redis client for caching (not BullMQ — BullMQ opens its own connections).
 * Uses maxRetriesPerRequest: null for compatibility with BullMQ-style usage on the same Redis.
 */
const getRedis = () => {
  if (!process.env.REDIS_URL) {
    return null;
  }
  if (!sharedClient) {
    sharedClient = new Redis(process.env.REDIS_URL, {
      maxRetriesPerRequest: null,
      enableReadyCheck: true,
    });
    sharedClient.on("error", (err) => {
      console.error("Redis client error:", err.message);
    });
  }
  return sharedClient;
};

module.exports = { getRedis };
