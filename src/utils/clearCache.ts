import { getRedis } from "../lib/redis";

const clearCache = async (patterns: string[] = []): Promise<void> => {
  try {
    const redis = await getRedis();

    for (const pattern of patterns) {
      let cursor = "0";

      do {
        const result = await redis.scan(cursor, {
          MATCH: pattern,
          COUNT: 100,
        });

        cursor = result.cursor;

        if (result.keys.length > 0) {
          await redis.del(result.keys);
        }
      } while (cursor !== "0");
    }
  } catch (error: unknown) {
    console.error("Cache clearing error:", error);

    throw error;
  }
};

export default clearCache;
