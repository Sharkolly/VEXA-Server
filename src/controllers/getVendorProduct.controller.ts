import { Request, Response, NextFunction } from "express";
import { fetchProductByVendor } from "../services/vendor.service";
import { getRedis } from "../lib/redis";

const RedisExpirationTime = process.env.REDIS_EXPIRATION_TIME;

if (!RedisExpirationTime) {
  throw new Error("Redis Expiration Time is not defined");
}

export const getVendorProduct = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    // const { productId } = req.params;

    const { product } = req.query || "";
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Number(req.query.limit) || 4, 50);

    const vendor = req.vendor as { _id: string } | undefined;

    const vendorId = vendor?._id;

    if (!vendorId) throw new Error("Please Login to view your product(s)");

    const CACHE_KEY = `fexa:vendor:${vendorId}:products:page=${page}:limit=${limit}`;

    const client = await getRedis();
    const cachedProductAndDetails = await client.get(CACHE_KEY);
    const parsedCache = cachedProductAndDetails
      ? (JSON.parse(cachedProductAndDetails) as {
          totalPages: number;
          totalProducts: number;
          products: unknown;
        })
      : null;

    // if(!cachedProduct)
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

    const { products, totalPages, totalProducts } = await fetchProductByVendor(
      vendorId,
      product as string,
      page,
      limit,
    );
    if (!products) {
      return res
        .status(404)
        .json({ message: "No Product yet, please upload your product" });
    }

    const toCache = { totalPages, products, totalProducts };
    await client.set(CACHE_KEY, JSON.stringify(toCache), {
      EX: +RedisExpirationTime,
    });
    return res.status(201).json({
      status: "success",
      data: products,
      currentPage: page,
      totalPages,
      totalProducts,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    });
  } catch (error) {
    next(error);
  }
};
