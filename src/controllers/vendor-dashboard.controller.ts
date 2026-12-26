import type { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import Order from "../models/Order";
import Product from "../models/Product";

interface AuthenticatedVendorRequest extends Request {
  vendor?: {
    _id?: string;
    id?: string;
    businessName?: string;
    name?: string;
    commissionRate?: number;
  };
  user?: {
    _id?: string;
    id?: string;
  };
}

export type VendorOrderStatus =
  | "pending"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export type VendorPaymentStatus = "paid" | "unpaid" | "refunded";

const ALLOWED_ORDER_STATUSES: VendorOrderStatus[] = [
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

const DEFAULT_COMMISSION_RATE = 0.1;

function resolveVendorId(req: AuthenticatedVendorRequest): string | null {
  const rawId =
    req.vendor?._id ?? req.vendor?.id ?? req.user?._id ?? req.user?.id;
  if (!rawId || !mongoose.Types.ObjectId.isValid(String(rawId))) {
    return null;
  }
  return String(rawId);
}

function mapPaymentStatus(status?: string): VendorPaymentStatus {
  if (status === "paid") return "paid";
  if (status === "refunded") return "refunded";
  return "unpaid";
}

function mapOrderStatus(status?: string): VendorOrderStatus {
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

function serializeVendorOrder(order: any, vendorId: string) {
  const allItems = Array.isArray(order.items) ? order.items : [];

  const vendorItems = allItems.filter((item: any) => {
    const itemVendorId =
      item?.vendor && typeof item.vendor === "object"
        ? String(item.vendor._id)
        : String(item?.vendor ?? "");
    return itemVendorId === vendorId;
  });

  const items = vendorItems.map((item: any, idx: number) => {
    const populatedProduct =
      item?.product && typeof item.product === "object" ? item.product : null;

    const productId = populatedProduct?._id
      ? String(populatedProduct._id)
      : item?.product
        ? String(item.product)
        : item?._id
          ? String(item._id)
          : `item_${idx}`;

    const image =
      Array.isArray(populatedProduct?.images) && populatedProduct.images[0]
        ? String(populatedProduct.images[0])
        : typeof populatedProduct?.image === "string"
          ? populatedProduct.image
          : undefined;

    return {
      id: productId,
      name: String(item?.name ?? populatedProduct?.name ?? "Product"),
      quantity: Number(item?.quantity ?? 1),
      price: Number(item?.price ?? 0),
      image,
    };
  });

  const totalAmount = items.reduce(
    (sum: number, item: { price: number; quantity: number }) =>
      sum + item.price * item.quantity,
    0,
  );

  const delivery = order.deliveryDetails ?? {};

  return {
    _id: String(order._id),
    orderNumber: String(
      order.paymentReference ||
        `FEXA-${String(order._id).slice(-6).toUpperCase()}`,
    ),
    customerName: String(delivery.fullName ?? "Customer"),
    customerEmail: String(delivery.email ?? ""),
    customerPhone: formatPhone(delivery.phone),
    items,
    totalAmount,
    paymentStatus: mapPaymentStatus(order.paymentStatus),
    paymentMethod: order.paymentReference ? "Paystack" : "Pending Checkout",
    orderStatus: mapOrderStatus(order.orderStatus),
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

function serializeVendorProduct(prod: any) {
  const stock = Number(prod?.stock ?? prod?.quantity ?? 0);
  const status: "active" | "low_stock" | "out_of_stock" =
    stock <= 0 ? "out_of_stock" : stock <= 5 ? "low_stock" : "active";

  const category =
    prod?.category && typeof prod.category === "object"
      ? String(prod.category.name ?? "General")
      : String(prod?.category ?? "General");

  return {
    _id: String(prod._id),
    name: String(prod?.name ?? "Unnamed Product"),
    category,
    price: Number(prod?.price ?? 0),
    stock,
    status,
  };
}

function sumUnits(orderList: Array<{ items: Array<{ quantity: number }> }>) {
  return orderList.reduce(
    (sum, ord) =>
      sum +
      (Array.isArray(ord.items)
        ? ord.items.reduce((s, i) => s + (Number(i.quantity) || 0), 0)
        : 0),
    0,
  );
}

export async function getVendorDashboard(
  req: AuthenticatedVendorRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const vendorId = resolveVendorId(req);
    if (!vendorId) {
      res.status(401).json({
        success: false,
        message: "Unauthorized: valid vendor authentication required",
      });
      return;
    }

    const vendorObjectId = new mongoose.Types.ObjectId(vendorId);
    const commissionRate =
      typeof req.vendor?.commissionRate === "number" &&
      req.vendor.commissionRate >= 0 &&
      req.vendor.commissionRate < 1
        ? req.vendor.commissionRate
        : DEFAULT_COMMISSION_RATE;

    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim().toLowerCase()
        : "";
    const statusFilter =
      typeof req.query.status === "string" ? req.query.status.trim() : "all";

    const [rawOrders, rawProducts] = await Promise.all([
      Order.find({ "items.vendor": vendorObjectId })
        .populate("items.product", "name images image")
        .sort({ createdAt: -1 })
        .lean(),
      // .limit(6),
      Product.find({ vendor: vendorObjectId })
        .sort({ stock: 1, createdAt: -1 })
        .limit(10)
        .lean()
        .catch(() => []),
    ]);

    const allVendorOrders = rawOrders
      .map((order) => serializeVendorOrder(order, vendorId))
      .filter((order) => order.items.length > 0);

    const paidOrders = allVendorOrders.filter(
      (o) => o.paymentStatus === "paid",
    );
    const unpaidOrders = allVendorOrders.filter(
      (o) => o.paymentStatus === "unpaid",
    );
    const cancelledOrRefunded = allVendorOrders.filter(
      (o) => o.orderStatus === "cancelled" || o.paymentStatus === "refunded",
    );
    const pendingFulfillment = allVendorOrders.filter(
      (o) => o.orderStatus === "pending" || o.orderStatus === "processing",
    );
    const shippedOrders = allVendorOrders.filter(
      (o) => o.orderStatus === "shipped",
    );
    const deliveredOrders = allVendorOrders.filter(
      (o) => o.orderStatus === "delivered",
    );

    const grossSales = paidOrders.reduce(
      (sum, o) => sum + (Number(o.totalAmount) || 0),
      0,
    );
    const commissionAmount = Math.round(grossSales * commissionRate);
    const netPayout = grossSales - commissionAmount;
    const totalUnitsSold = sumUnits(paidOrders);
    const avgOrderValue =
      paidOrders.length > 0 ? Math.round(grossSales / paidOrders.length) : 0;
    const fulfillmentRate =
      paidOrders.length > 0
        ? Math.round((deliveredOrders.length / paidOrders.length) * 100)
        : 0;

    const now = new Date();
    const currentMonthKey = `${now.getFullYear()}-${now.getMonth()}`;
    const thisMonthNetPayout = Math.round(
      paidOrders
        .filter((o) => {
          const d = new Date(o.createdAt);
          return `${d.getFullYear()}-${d.getMonth()}` === currentMonthKey;
        })
        .reduce(
          (sum, o) => sum + (Number(o.totalAmount) || 0) * (1 - commissionRate),
          0,
        ),
    );

    const metrics = {
      totalOrders: allVendorOrders.length,
      paidOrdersCount: paidOrders.length,
      grossSales,
      commissionAmount,
      netPayout,
      pendingFulfillmentCount: pendingFulfillment.length,
      shippedCount: shippedOrders.length,
      deliveredCount: deliveredOrders.length,
      cancelledOrRefundedCount: cancelledOrRefunded.length,
      unpaidCount: unpaidOrders.length,
      totalUnitsSold,
      avgOrderValue,
      fulfillmentRate,
      thisMonthNetPayout,
    };

    const groupedByDay = new Map<
      string,
      { date: string; gross: number; payout: number; units: number }
    >();

    paidOrders
      .slice()
      .sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      )
      .forEach((order) => {
        const d = new Date(order.createdAt);
        const label = Number.isNaN(d.getTime())
          ? "Order"
          : d.toLocaleDateString("en-NG", { month: "short", day: "numeric" });
        const gross = Number(order.totalAmount) || 0;
        const payout = Math.round(gross * (1 - commissionRate));
        const units = sumUnits([order]);

        const existing = groupedByDay.get(label);
        if (existing) {
          existing.gross += gross;
          existing.payout += payout;
          existing.units += units;
        } else {
          groupedByDay.set(label, { date: label, gross, payout, units });
        }
      });

    const revenueChartData = Array.from(groupedByDay.values());

    const fulfillmentChartData = [
      { stage: "Pending", count: metrics.pendingFulfillmentCount },
      { stage: "Shipped", count: metrics.shippedCount },
      { stage: "Delivered", count: metrics.deliveredCount },
      { stage: "Cancelled", count: metrics.cancelledOrRefundedCount },
    ];

    const filteredOrders = allVendorOrders.filter((ord) => {
      const matchesStatus =
        !statusFilter ||
        statusFilter === "all" ||
        ord.orderStatus === statusFilter;
      if (!matchesStatus) return false;
      if (!search) return true;
      return (
        ord.orderNumber.toLowerCase().includes(search) ||
        ord.customerName.toLowerCase().includes(search) ||
        ord.customerEmail.toLowerCase().includes(search)
      );
    });

    const products = Array.isArray(rawProducts)
      ? rawProducts.map(serializeVendorProduct)
      : [];

    res.status(201).json({
      success: true,
      vendorName: req.vendor?.businessName || req.vendor?.name || "FEXA Vendor",
      commissionRate,
      metrics,
      revenueChartData,
      fulfillmentChartData,
      orders: filteredOrders,
      products,
    });
  } catch (error) {
    next(error);
  }
}

// export async function updateVendorDashboardOrderStatus(
//   req: AuthenticatedVendorRequest,
//   res: Response,
// ): Promise<void> {
//   try {
//     const vendorId = resolveVendorId(req);
//     if (!vendorId) {
//       res.status(401).json({
//         success: false,
//         message: "Unauthorized: valid vendor authentication required",
//       });
//       return;
//     }

//     const vendorObjectId = new mongoose.Types.ObjectId(vendorId);
//     const { orderId } = req.params;
//     const { orderStatus } = req.body as { orderStatus?: string };

//     if (!mongoose.Types.ObjectId.isValid(orderId)) {
//       res.status(400).json({
//         success: false,
//         message: "Invalid order ID",
//       });
//       return;
//     }

//     if (
//       !orderStatus ||
//       !ALLOWED_ORDER_STATUSES.includes(orderStatus as VendorOrderStatus)
//     ) {
//       res.status(400).json({
//         success: false,
//         message: `Invalid orderStatus. Allowed values: ${ALLOWED_ORDER_STATUSES.join(", ")}`,
//       });
//       return;
//     }

//     const updatedOrder = await Order.findOneAndUpdate(
//       {
//         _id: orderId,
//         "items.vendor": vendorObjectId,
//       },
//       {
//         $set: { orderStatus },
//       },
//       { new: true },
//     )
//       .populate("items.product", "name images image")
//       .lean();

//     if (!updatedOrder) {
//       res.status(404).json({
//         success: false,
//         message: "Order not found for this vendor",
//       });
//       return;
//     }

//     res.status(200).json({
//       success: true,
//       message: "Order fulfillment status updated",
//       order: serializeVendorOrder(updatedOrder, vendorId),
//     });
//   } catch (error) {
//    next(error)
//   }
// }
