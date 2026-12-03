import { Request, Response, NextFunction } from "express";
import { fetchSelectedCategories } from "../services/vendor.service";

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
    const selectedCategories = await fetchSelectedCategories(vendorId);
    res.status(200).json({
      status: "success",
      data: selectedCategories,
    });
  } catch (err) {
    next(err);
  }
};
