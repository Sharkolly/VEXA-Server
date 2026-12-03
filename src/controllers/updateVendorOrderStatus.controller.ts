import type { Request, Response } from "express";
import mongoose from "mongoose";
import Order from "../models/Order";

interface AuthenticatedVendorRequest extends Request {
  vendor?: {
    _id: string;
    id?: string;
  };
  user?: {
    _id: string;
    id?: string;
  };
}

type UiOrderStatus =
  | "pending"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

type UiPaymentStatus = "paid" | "unpaid" | "refunded";

const ALLOWED_VENDOR_ORDER_STATUSES: UiOrderStatus[] = [
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

function mapSchemaPaymentToUi(status?: string): UiPaymentStatus {
  if (status === "paid") return "paid";
  return "unpaid";
}

function mapSchemaOrderStatusToUi(status?: string): UiOrderStatus {
  if (
    status === "pending" ||
    status === "processing" ||
    status === "shipped" ||
    status === "delivered" ||
    status === "cancelled"
  ) {
    return status;
  }
  return "pending";
}

function formatPhone(phone?: number | string): string {
  if (phone === undefined || phone === null) return "";
  const raw = String(phone).trim();
  if (!raw) return "";
  if (raw.startsWith("+")) return raw;
  if (raw.startsWith("234")) return `+${raw}`;
  if (raw.startsWith("0")) return `+234 ${raw.slice(1)}`;
  return `+234 ${raw}`;
}

function serializeOrderForVendorUi(order: any, vendorId: string) {
  const allItems = Array.isArray(order.items) ? order.items : [];

  // Only include items belonging to this vendor
  const vendorItems = allItems.filter((item: any) => {
    const itemVendorId =
      item?.vendor && typeof item.vendor === "object"
        ? String(item.vendor._id)
        : String(item?.vendor ?? "");
    return itemVendorId === vendorId;
  });

  const mappedItems = vendorItems.map((item: any, index: number) => {
    const populatedProduct =
      item?.product && typeof item.product === "object" ? item.product : null;

    const productId = populatedProduct?._id
      ? String(populatedProduct._id)
      : item?.product
        ? String(item.product)
        : item?._id
          ? String(item._id)
          : `item_${index}`;

    const image =
      Array.isArray(populatedProduct?.images) && populatedProduct.images[0]
        ? String(populatedProduct.images[0])
        : typeof populatedProduct?.image === "string"
          ? populatedProduct.image
          : "";

    return {
      id: productId,
      name: String(item?.name ?? populatedProduct?.name ?? "Product"),
      quantity: Number(item?.quantity ?? 1),
      price: Number(item?.price ?? 0),
      image,
    };
  });

  // Compute vendor's share of the order total
  const vendorTotalAmount = mappedItems.reduce(
    (sum: number, item: { price: number; quantity: number }) =>
      sum + item.price * item.quantity,
    0,
  );

  const delivery = order.deliveryDetails ?? {};

  return {
    _id: String(order._id),
    orderNumber: String(
      order.paymentReference || `FEX-${String(order._id).slice(-6).toUpperCase()}`,
    ),
    customerName: String(delivery.fullName ?? "Customer"),
    customerEmail: String(delivery.email ?? ""),
    customerPhone: formatPhone(delivery.phone),
    items: mappedItems,
    totalAmount: vendorTotalAmount,
    paymentStatus: mapSchemaPaymentToUi(order.paymentStatus),
    paymentMethod: order.paymentReference ? "Paystack" : "Pending Checkout",
    orderStatus: mapSchemaOrderStatusToUi(order.orderStatus),
    shippingAddress: {
      street: String(delivery.address ?? ""),
      city: String(delivery.city ?? ""),
      state: String(delivery.state ?? ""),
    },
    createdAt: order.createdAt
      ? new Date(order.createdAt).toISOString()
      : new Date().toISOString(),
  };
}

export async function updateVendorOrderStatus(
  req: AuthenticatedVendorRequest,
  res: Response,
): Promise<void> {
  try {
    const rawVendorId = req.vendor?._id ?? req.vendor?.id ?? req.user?._id ?? req.user?.id;
    if (!rawVendorId || !mongoose.Types.ObjectId.isValid(String(rawVendorId))) {
      res.status(401).json({
        success: false,
        message: "Unauthorized: valid vendor authentication required",
      });
      return;
    }

    const vendorId = String(rawVendorId);
    const vendorObjectId = new mongoose.Types.ObjectId(vendorId);
    const { orderId } = req.params;
    const { orderStatus } = req.body as { orderStatus?: string };

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
      return;
    }

    if (
      !orderStatus ||
      !ALLOWED_VENDOR_ORDER_STATUSES.includes(orderStatus as UiOrderStatus)
    ) {
      res.status(400).json({
        success: false,
        message: `Invalid orderStatus. Must be one of: ${ALLOWED_VENDOR_ORDER_STATUSES.join(", ")}`,
      });
      return;
    }

    const updatedOrder = await Order.findOneAndUpdate(
      {
        _id: orderId,
        "items.vendor": vendorObjectId,
      },
      {
        $set: { orderStatus },
      },
      { new: true },
    )
      .populate("items.product", "name images image")
      .lean();

    if (!updatedOrder) {
      res.status(404).json({
        success: false,
        message: "Order not found for this vendor",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Order status updated",
      order: serializeOrderForVendorUi(updatedOrder, vendorId),
    });
  } catch (error) {
    console.error("updateVendorOrderStatus error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update order status",
    });
  }
}