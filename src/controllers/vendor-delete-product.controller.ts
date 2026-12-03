import { Request, Response, NextFunction } from "express";
import { deleteVendorProduct } from "../services/vendor.service";

export const deleteProduct = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const { productId } = req.params;

  try {
    await deleteVendorProduct(productId);
    res.status(200).json({
      message: "Product deleted successfully",
      // product: deletedProduct,
    });
  } catch (err) {
    next(err);
  }
};
