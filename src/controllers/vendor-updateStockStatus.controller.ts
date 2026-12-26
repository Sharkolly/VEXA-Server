import { Request, Response, NextFunction } from "express";
import { updateStock } from "../services/vendor.service";

export const updateStockStatus = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const vendor = req.vendor as { _id: string } | undefined;

    const { id } = req.params;

    const { stock } = req.body;

    const vendorId = vendor?._id;

    if (!vendorId)
      res
        .status(404)
        .json({
          message: "Please Login to update your product stock status",
          success: false,
        });

    await updateStock(id, stock);

    res
      .status(201)
      .json({ success: true, message: "Stock Status Updated Successfully" });
  } catch (err) {
    next(err);
  }
};
