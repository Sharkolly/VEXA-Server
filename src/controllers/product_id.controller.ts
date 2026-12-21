import { Request, Response, NextFunction } from "express";
import { getProductSlug } from "../services/product.services";
import { getRedis } from "../lib/redis";

const CACHE_KEY = "fexa:products:single_product";

const RedisExpirationTime = process.env.REDIS_EXPIRATION_TIME;

if (!RedisExpirationTime) {
  throw new Error("Redis Expiration Time is not defined");
}

export const getSingleProduct = async (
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

    const { slug, category, subCategory, id } = req.params;
    const product = await getProductSlug(slug, category, subCategory, id);

    await client.set(CACHE_KEY, JSON.stringify(product), {
      EX: +RedisExpirationTime,
    });
    return res
      .status(200)
      .json({ status: "success", success: true, data: product });
  } catch (error) {
    next(error);
  }
};
