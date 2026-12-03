import type { Request, Response, NextFunction } from "express";
import Order from "../models/Order";

interface AuthenticatedRequest extends Request {
  user?: {
    _id: string;
    id?: string;
  };
}


export async function getSuccessfulOrderById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user?._id ?? req.user?.id;
    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Unauthorized: user not authenticated",
      });
      return;
    }

    const { orderId } = req.params;

    const order = await Order.findOne({
      _id: orderId,
      customer: userId,
      paymentStatus: "paid",
    })
      .populate("items.product", "name images slug")
      .populate("items.vendor", "name businessName")
      .lean();

    if (!order) {
      res.status(404).json({
        success: false,
        message: "Paid order not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      order,
    });
  } catch (error) {
    next(error)
  }
}