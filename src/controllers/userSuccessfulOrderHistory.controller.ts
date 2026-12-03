import type { Request, Response, NextFunction } from "express";
import Order from "../models/Order";

interface AuthenticatedRequest extends Request {
  user?: {
    _id: string;
    id?: string;
  };
}

export async function getSuccessfulOrderHistory(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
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

    const search =
      typeof req.query.search === "string" ? req.query.search.trim() : "";

    const filter: Record<string, unknown> = {
      customer: userId,
      paymentStatus: "paid",
    };

    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escaped, "i");
      filter.$or = [
        { paymentReference: regex },
        { "items.name": regex },
        { "deliveryDetails.city": regex },
        { "deliveryDetails.state": regex },
      ];
    }

    const orders = await Order.find(filter)
      .populate("items.product", "name images slug")
    //   .populate("items.vendor", "name businessName")
      .sort({ createdAt: -1 })
      .lean();

    const totalSpent = orders.reduce(
      (sum, order) => sum + (Number(order.total) || 0),
      0,
    );

    console.log(orders.length, totalSpent, orders);
    res.status(200).json({
      success: true,
      count: orders.length,
      totalSpent,
      orders,
    });
  } catch (error) {
    console.error("Error fetching successful order history:", error);
    res.status(500).json({
      success: false,
      message: "Failed to load order history",
    });
  }
}
