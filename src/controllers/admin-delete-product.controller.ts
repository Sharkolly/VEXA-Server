import { Request, Response, NextFunction } from "express";
import { deleteAdminProduct } from "../services/admin.service";

export const deleteProduct = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const { productId } = req.params;

  try {
    await deleteAdminProduct(productId);  
    res
      .status(200)
      .json({
        message: "Product deleted successfully",
        // product: deletedProduct,
      });
  } catch (err) {
    next(err);
  }
};
