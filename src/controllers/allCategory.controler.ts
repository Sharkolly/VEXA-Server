import { Request, Response, NextFunction } from "express";
import { getCategory } from "../services/product.services";
import { getRedis } from "../lib/redis";

const CACHE_KEY = "fexa:products:all_category";

const RedisExpirationTime = process.env.REDIS_EXPIRATION_TIME;

if (!RedisExpirationTime) {
  throw new Error("Redis Expiration Time is not defined");
}

export const AllCategory = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const client = await getRedis();
    const cached = await client.get(CACHE_KEY);
    if (cached) {
      return res.status(200).json({
        fromCache: true,
        status: "success",
        data: JSON.parse(cached),
      });
    }

    const allCategory = await getCategory();

    await client.set(CACHE_KEY, JSON.stringify(["all", ...allCategory]), {
      EX: +RedisExpirationTime,
    });

    return res
      .status(200)
      .json({
        status: "success",
        success: true,
        data: ["all", ...allCategory],
      });
  } catch (err) {
    next(err);
  }
};
