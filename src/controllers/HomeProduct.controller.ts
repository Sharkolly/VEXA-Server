import { Response, Request, NextFunction } from "express";
import { GetHomeProduct } from "../services/product.services";
import { getRedis } from "../lib/redis";

// const CACHE_KEY = "fexa:products:home_products";

export const getHomeProduct = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    // const client = await getRedis();
    // const cached = await client.get(CACHE_KEY);
    // if (cached) {
    //   return res.status(201).json({
    //     fromCache: true,
    //     success: true,
    //     data: JSON.parse(cached),
    //   });
    // };

    const homeProduct = await GetHomeProduct();

    // await client.set(CACHE_KEY, JSON.stringify(homeProduct), { EX: 300 });

    return res.status(201).json({ status: "success", data: homeProduct });
  } catch (err) {
    next(err);
  }
};
