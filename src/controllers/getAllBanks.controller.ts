import axios from "axios";
import { Request, Response, NextFunction } from "express";
import { getRedis } from "../lib/redis";

const CACHE_KEY = "fexa:vendor:all_banks";

export const AllBanks = async (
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

    const { data } = await axios.get(
      "https://api.paystack.co/bank?country=nigeria",
    );

    await client.set(CACHE_KEY, JSON.stringify(data), { EX: 300 });
    return res.status(201).json({ status: true, data });
  } catch (err) {
    next(err);
  }
};
