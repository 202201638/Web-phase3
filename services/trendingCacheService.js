const { getRedis } = require("../config/redis");

const GEN_KEY = "trending:gen";

const buildDataKey = (generation, params) => {
  const skip = Number(params.skip) || 0;
  const limit = Number(params.limit) || 12;
  const search = (params.search || "").trim();
  const sortBy = params.sortBy || "";
  return `trending:data:${generation}:${skip}:${limit}:${search}:${sortBy}`;
};

const getGeneration = async (redis) => {
  const g = await redis.get(GEN_KEY);
  return g != null ? String(g) : "0";
};

const bumpTrendingGeneration = async () => {
  const redis = getRedis();
  if (!redis) return;
  try {
    await redis.incr(GEN_KEY);
  } catch (e) {
    console.warn("Trending cache bump failed:", e.message);
  }
};

const trendingCacheTtlSec = () =>
  Math.max(5, parseInt(process.env.TRENDING_CACHE_TTL_SEC || "90", 10));

/**
 * Read-through cache for trending feed list payloads (JSON array).
 */
const wrapTrendingFetch = async (params, fetchFn) => {
  const redis = getRedis();
  if (!redis) {
    return fetchFn();
  }
  const ttl = trendingCacheTtlSec();
  try {
    const gen = await getGeneration(redis);
    const key = buildDataKey(gen, params);
    const cached = await redis.get(key);
    if (cached) {
      return JSON.parse(cached);
    }
    const data = await fetchFn();
    await redis.setex(key, ttl, JSON.stringify(data));
    return data;
  } catch (e) {
    console.warn("Trending cache read/write failed, using DB:", e.message);
    return fetchFn();
  }
};

module.exports = {
  bumpTrendingGeneration,
  wrapTrendingFetch,
};
