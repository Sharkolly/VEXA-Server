import axios from "axios";
import Order from "../models/Order";
import { Response, Request, NextFunction } from "express";

export const verifyReference = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const { user } = req;

  if (!user) {
    return res.status(401).json({
      message: "Unauthorized",
      status: false,
    });
  }
  const { reference } = req.params;

  try {
    const response = await axios.get(
      `https://api.paystack.co/transaction/verify/${reference}`,
      {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
        },
      },
    );

    const order = await Order.findOne({
      paymentReference: reference,
    });
console.log(response.data.data.status)
    if (!order) {
      return res
        .status(404)
        .json({ message: "Order not found", status: false });
    }
    if (order.paymentStatus === "paid") {
      return res.status(200).json({ message: "paid", status: true });
    }

    if (response.data.data.status == "success") {
      order.paymentStatus = "paid";
      order.orderStatus = "processing";

      await order.save();
    } else if (
      response.data.data.status == "pending" ||
      response.data.data.status == "processing" ||
      response.data.data.status == "ongoing"
    ) {
      order.paymentStatus = "pending";
      order.orderStatus = "pending";

      await order.save();
    } else {
        order.paymentStatus = response.data.data.status;
        order.orderStatus = "cancelled";
        await order.save();
    }

    return res
      .status(200)
      .json({ message: response.data.data.status, status: true });
  } catch (err) {
    next(err);
  }
};
