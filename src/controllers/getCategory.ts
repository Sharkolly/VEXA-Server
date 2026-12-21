import { Request, Response, NextFunction } from "express";
import { getCategory, searchCategory } from "../services/product.services";
import { getRedis } from "../lib/redis";

export const Category = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const { search: category } = req.query || "";
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Number(req.query.limit) || 12, 50);

  const CACHE_KEY_PRODUCT_CATEGORY = `fexa:products:category=${category}`;
  try {
    const client = await getRedis();
    const cachedProductAndDetails = await client.get(
      CACHE_KEY_PRODUCT_CATEGORY,
    );
    const parsedCache = cachedProductAndDetails
      ? (JSON.parse(cachedProductAndDetails) as {
          totalPages: number;
          totalProducts: number;
          products: unknown;
        })
      : null;

    if (parsedCache) {
      return res.status(201).json({
        fromCached: true,
        success: true,
        data: parsedCache.products,
        currentPage: page,
        totalPages: parsedCache.totalPages,
        totalProducts: parsedCache.totalProducts,
        hasNextPage: page < parsedCache.totalPages,
        hasPreviousPage: page > 1,
      });
    }

    const { products, totalPages, totalProducts } = await searchCategory(
      category as string,
      page,
      limit,
    );

    const RedisExpirationTime = process.env.REDIS_EXPIRATION_TIME;

    if (!RedisExpirationTime) {
      throw new Error("Redis Expiration Time is not defined");
    }
    const toCache = { totalPages, products, totalProducts };
    await client.set(CACHE_KEY_PRODUCT_CATEGORY, JSON.stringify(toCache), {
      EX: +RedisExpirationTime,
    });

    return res.status(200).json({
      success: true,
      data: products,
      currentPage: page,
      totalPages,
      totalProducts,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    });
  } catch (err) {
    next(err);
  }
};
