import { Request, Response, NextFunction } from "express";
import { fetchProductByVendor } from "../services/vendor.service";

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

    return res.status(200).json({
      status: "success",
      data: products,
      currentPage: page,
      totalPages,
      totalProducts,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    });

  } catch (error) {
    next(error)
  }
};
