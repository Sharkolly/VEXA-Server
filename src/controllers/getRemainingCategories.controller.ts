import { Request, Response, NextFunction } from "express";
import { getRemainingSubCategories } from "../services/vendor.service";
import { getRedis } from "../lib/redis";

const CACHE_KEY = "fexa:vendor:available_subcategories";

const RedisExpirationTime = process.env.REDIS_EXPIRATION_TIME;

if (!RedisExpirationTime) {
  throw new Error("Redis Expiration Time is not defined");
}

export const getAvailableSubCategories = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const client = await getRedis();
    const cached = await client.get(CACHE_KEY);
    if (cached) {
      return res.status(201).json({
        fromCache: true,
        success: true,
        data: JSON.parse(cached),
      });
    }

    const availableCategories = await getRemainingSubCategories();
    await client.set(CACHE_KEY, JSON.stringify(availableCategories), {
      EX: +RedisExpirationTime,
    });
    return res.status(201).json({ data: availableCategories, success: true });
  } catch (error) {
    next(error);
  }
};
