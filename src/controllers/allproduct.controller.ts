import { Request, Response, NextFunction } from "express";
import {
  getAllProductsFromDB,
  getCategory,
  searchProduct,
  // totalProduct,
} from "../services/product.services";
import { getRedis } from "../lib/redis";

export const getAllProducts = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const { search } = req.query || "";
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Number(req.query.limit) || 12, 50);

  const CACHE_KEY_PRODUCT_SEARCH = `fexa:products:search=${search}:page=${page}:limit=${limit}`;
  const CACHE_KEY_PRODUCT = `fexa:products`;

  const client = await getRedis();

  const RedisExpirationTime = process.env.REDIS_EXPIRATION_TIME;

  if (!RedisExpirationTime) {
    throw new Error("Redis Expiration Time is not defined");
  }
  try {
    const subCategories = await getCategory();
    if (search) {
      const cachedProductAndDetails = await client.get(
        CACHE_KEY_PRODUCT_SEARCH,
      );
      const parsedCache = cachedProductAndDetails
        ? (JSON.parse(cachedProductAndDetails) as {
            totalPages: number;
            totalProducts: number;
            products: unknown;
            subCategories: unknown;
          })
        : null;

      if (parsedCache) {
        return res.status(201).json({
          fromCached: true,
          success: true,
          data: parsedCache.products,
          subCategories: parsedCache.subCategories,
          currentPage: page,
          totalPages: parsedCache.totalPages,
          totalProducts: parsedCache.totalProducts,
          hasNextPage: page < parsedCache.totalPages,
          hasPreviousPage: page > 1,
        });
      }

      const { products, totalPages, totalProducts } = await searchProduct(
        search as string,
        page,
        limit,
      );

      const toCache = { totalPages, products, totalProducts, subCategories };
      await client.set(CACHE_KEY_PRODUCT_SEARCH, JSON.stringify(toCache), {
        EX: +RedisExpirationTime,
      });

      return res.status(200).json({
        status: "success",
        data: products,
        subCategories,
        currentPage: page,
        totalPages,
        totalProducts,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      });
    }

    const cachedProductAndDetails = await client.get(CACHE_KEY_PRODUCT);
    const parsedCache = cachedProductAndDetails
      ? (JSON.parse(cachedProductAndDetails) as {
          allProducts: number;
          subCategories: unknown;
        })
      : null;

    if (parsedCache) {
      return res.status(201).json({
        fromCached: true,
        success: true,
        data: parsedCache.allProducts,
        subCategories: parsedCache.subCategories,
      });
    }

    const allProducts = await getAllProductsFromDB();

    const toCache = { allProducts, subCategories };
    await client.set(CACHE_KEY_PRODUCT, JSON.stringify(toCache), {
      EX: +RedisExpirationTime,
    });

    return res.status(201).json({
      success: true,
      data: allProducts,
      subCategories,
    });
  } catch (error) {
    next(error);
  }
};
