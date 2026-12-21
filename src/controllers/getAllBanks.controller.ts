import axios from "axios";
import { Request, Response, NextFunction } from "express";
import { getRedis } from "../lib/redis";

const CACHE_KEY = "fexa:vendor:all_banks";

const RedisExpirationTime = process.env.REDIS_EXPIRATION_TIME;

if (!RedisExpirationTime) {
  throw new Error("Redis Expiration Time is not defined");
}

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
        sucess: true,
        status: "success",
        data: JSON.parse(cached),
      });
    }

    const { data } = await axios.get(
      "https://api.paystack.co/bank?country=nigeria",
    );

    await client.set(CACHE_KEY, JSON.stringify(data), {
      EX: +RedisExpirationTime,
    }); 
    return res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};
