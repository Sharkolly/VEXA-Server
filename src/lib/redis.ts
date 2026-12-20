import { createClient } from "redis";

const redis = createClient({ url: process.env.REDIS_URL });

redis.on("error", (err) => console.log("Redis error:", err.message));

export async function getRedis() {
  if (!redis.isOpen) {
    await redis.connect();
  }
  return redis;
}

export async function clearProductCache() {
  const client = await getRedis();
  const keysToDelete: string[] = [];

  for await (const key of client.scanIterator({
    MATCH: "fexa:products:*",
    COUNT: 100,
  })) {
    keysToDelete.push(String(key));
  }

  if (keysToDelete.length > 0) {
    await client.del(keysToDelete);
  }

  return keysToDelete.length;
}

export async function clearVendorCache() {
  const client = await getRedis();
  const keysToDelete: string[] = [];

  for await (const key of client.scanIterator({
    MATCH: "fexa:products:*",
    COUNT: 100,
  })) {
    keysToDelete.push(String(key));
  }

  if (keysToDelete.length > 0) {
    await client.del(keysToDelete);
  }

  return keysToDelete.length;
}