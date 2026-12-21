import { Request, Response, NextFunction } from "express";
import { fetchSelectedCategories } from "../services/vendor.service";
import { getRedis } from "../lib/redis";

const CACHE_KEY = "fexa:vendor:selected_categories";

const RedisExpirationTime = process.env.REDIS_EXPIRATION_TIME;

if (!RedisExpirationTime) {
  throw new Error("Redis Expiration Time is not defined");
}

export const VendorSelectedCategory = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const vendor = req.vendor as { _id: string } | undefined;

  const vendorId = vendor?._id;

  if (!vendorId)
    throw new Error("Please Login to view your category and sub-catgeories");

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
    const selectedCategories = await fetchSelectedCategories(vendorId);
    if (!selectedCategories) {
      return res
        .status(404)
        .json({ success: false, message: "Selected categories not found" });
    }

    await client.set(CACHE_KEY, JSON.stringify(selectedCategories), {
      EX: +RedisExpirationTime,
    });
    return res.status(201).json({
      success: true,
      data: selectedCategories,
    });
  } catch (err) {
    next(err);
  }
};
