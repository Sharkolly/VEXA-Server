import { Request, Response, NextFunction } from "express";
const getVendor = async (req: Request, res: Response, next: NextFunction) => {
  try {
    return res.status(201).json({ message: req.vendor });

  } catch (err) {
    next(err);
  }
};

export default getVendor;
