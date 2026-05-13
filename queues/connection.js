/**
 * BullMQ connection options derived from REDIS_URL.
 * @see https://docs.bullmq.io/guide/connections
 */
const parseRedisUrl = () => {
  const raw = process.env.REDIS_URL || "redis://127.0.0.1:6379";
  try {
    const u = new URL(raw);
    const port = u.port ? Number(u.port) : 6379;
    const conn = {
      host: u.hostname,
      port,
      maxRetriesPerRequest: null,
    };
    if (u.password) {
      conn.password = decodeURIComponent(u.password);
    }
    if (u.username) {
      conn.username = decodeURIComponent(u.username);
    }
    return conn;
  } catch {
    return { host: "127.0.0.1", port: 6379, maxRetriesPerRequest: null };
  }
};

module.exports = parseRedisUrl();
