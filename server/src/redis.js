import { createClient } from "redis";

const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";
const inMemoryStore = new Map();
let redisEnabled = false;

const rawRedisClient = createClient({
  url: redisUrl,
  socket: {
    // Avoid infinite reconnect spam when Redis is unavailable.
    reconnectStrategy: () => false,
  },
});

rawRedisClient.on("error", (err) => {
  if (redisEnabled) {
    console.error("Redis error:", err.message);
  }
});

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const connectWithTimeout = async (timeoutMs = 2000) => {
  try {
    await Promise.race([
      rawRedisClient.connect(),
      wait(timeoutMs).then(() => {
        throw new Error(`Redis connect timeout after ${timeoutMs}ms`);
      }),
    ]);
    redisEnabled = rawRedisClient.isOpen;
    if (redisEnabled) {
      console.log("Redis connected");
    }
  } catch (err) {
    redisEnabled = false;
    const reason =
      err?.message || err?.code || (typeof err === "string" ? err : "unknown error");
    console.warn(
      `Redis unavailable (${reason}). Continuing with in-memory fallback.`
    );

    if (rawRedisClient.isOpen) {
      try {
        await rawRedisClient.disconnect();
      } catch (_disconnectErr) {
        // Ignore disconnect errors during fallback setup.
      }
    }
  }
};

await connectWithTimeout();

const fallbackRedisClient = {
  get isOpen() {
    return false;
  },
  async setEx(key, ttlSeconds, value) {
    inMemoryStore.set(key, value);
    setTimeout(() => inMemoryStore.delete(key), ttlSeconds * 1000).unref?.();
    return "OK";
  },
  async get(key) {
    return inMemoryStore.has(key) ? inMemoryStore.get(key) : null;
  },
  async keys(pattern) {
    if (pattern === "*") {
      return Array.from(inMemoryStore.keys());
    }
    if (pattern.endsWith("*")) {
      const prefix = pattern.slice(0, -1);
      return Array.from(inMemoryStore.keys()).filter((key) =>
        key.startsWith(prefix)
      );
    }
    return inMemoryStore.has(pattern) ? [pattern] : [];
  },
};

const redisClient = redisEnabled ? rawRedisClient : fallbackRedisClient;

export default redisClient;
