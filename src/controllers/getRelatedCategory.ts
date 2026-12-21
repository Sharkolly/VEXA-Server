import { Request, Response, NextFunction } from "express";
import { relatedCategory } from "../services/product.services";
import { getRedis } from "../lib/redis";

const CACHE_KEY = "fexa:products:related_products";

const RedisExpirationTime = process.env.REDIS_EXPIRATION_TIME;

if (!RedisExpirationTime) {
  throw new Error("Redis Expiration Time is not defined");
}

export const RelatedCategory = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const { category } = req.params;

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
    const relatedProducts = await relatedCategory(category as string);
    if (!relatedProducts) {
      return res.status(404).json({
        message: "Related Category is empty",
        success: false,
        data: [],
      });
    }

    await client.set(CACHE_KEY, JSON.stringify(relatedProducts), {
      EX: +RedisExpirationTime,
    });
    return res.status(200).json({ success: true, data: relatedProducts });
  } catch (err) {
    next(err);
  }
};
