import { Request, Response, NextFunction } from "express";
import { getCategory } from "../services/product.services";
import { getRedis } from "../lib/redis";

const CACHE_KEY = "fexa:products:all_category";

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
      EX: 900,
    });

    return res
      .status(200)
      .json({ status: true, data: ["all", ...allCategory] });
  } catch (err) {
    next(err);
  }
};
