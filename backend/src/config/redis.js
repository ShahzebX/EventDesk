import { env } from "./env.js";

export function getRedisConnection() {
  const url = new URL(env.REDIS_URL);
  const db =
    url.pathname && url.pathname.length > 1
      ? Number(url.pathname.slice(1))
      : undefined;

  return {
    host: url.hostname,
    port: Number(url.port) || 6379,
    ...(url.username && { username: decodeURIComponent(url.username) }),
    ...(url.password && { password: decodeURIComponent(url.password) }),
    ...(Number.isInteger(db) && { db }),
    ...(url.protocol === "rediss:" && { tls: {} }),
    maxRetriesPerRequest: null,
  };
}
