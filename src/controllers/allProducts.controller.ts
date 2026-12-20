import { Request, Response, NextFunction } from "express";
import { getProductsFromDB } from "../services/product.services";
// import { getRedis } from "../lib/redis";

// const CACHE_KEY = "fexa:products:shop_products";

export const getShopProducts = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    // const client = await getRedis();
    // const cached = await client.get(CACHE_KEY);
    // if (cached) {
    //   return res.status(200).json({
    //     fromCache: true,
    //     status: "success",
    //     data: JSON.parse(cached),
    //   });
    // }
    const all_products = await getProductsFromDB();

    // await client.set(CACHE_KEY, JSON.stringify(all_products), { EX: 300 });

    return res.status(201).json({ status: "success", data: all_products });
  } catch (error) {
    next(error);
  }
};
