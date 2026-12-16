// import crypto from "crypto";
// import type { Request, Response, NextFunction } from "express";
// import Order from "../models/Order";
// import Vendor from "../models/Vendor";
// import { orderForVendors } from "../templates/order.vendors";
// import sendEmail from "../helpers/resend.helpers";
// import { orderConfirmationForCustomer } from "../templates/order.user";
// import { adminNewOrderEmail } from "../templates/order.admin";

// interface PaystackWebhookPayload {
//   event: string;
//   data?: {
//     reference?: string;
//     amount?: number;
//     currency?: string;
//     paid_at?: string | null;
//     gateway_response?: string;
//     metadata?: {
//       orderId?: string;
//       [key: string]: unknown;
//     };
//   };
// }

// interface VendorItemGroup {
//   vendorId: string;
//   products: Array<{
//     productName: string;
//     quantity: number;
//     price: number;
//   }>;
//   subtotal: number;
// }

// const VENDOR_COMMISSION_RATE = 0.1; // 10% example - update to match FEXA's commission rate

// function verifyPaystackSignature(
//   rawBody: Buffer,
//   signatureHeader: string | undefined,
//   secret: string,
// ): boolean {
//   if (!signatureHeader || !secret) return false;

//   const computedHash = crypto
//     .createHmac("sha512", secret)
//     .update(rawBody)
//     .digest("hex");

//   const sigBuf = Buffer.from(signatureHeader, "utf8");
//   const hashBuf = Buffer.from(computedHash, "utf8");

//   if (sigBuf.length !== hashBuf.length) return false;
//   return crypto.timingSafeEqual(sigBuf, hashBuf);
// }

// export async function handlePaystackWebhook(
//   req: Request,
//   res: Response,
//   next: NextFunction
// ): Promise<void> {
//   const secretKey = process.env.PAYSTACK_SECRET_KEY;
//   if (!secretKey) {
//     console.error("PAYSTACK_SECRET_KEY is missing");
//     res.status(500).send("Server configuration error");
//     return;
//   }

//   const rawBody = Buffer.isBuffer(req.body)
//     ? req.body
//     : Buffer.from(JSON.stringify(req.body ?? ""), "utf8");

//   const signature = req.header("x-paystack-signature");
//   if (!verifyPaystackSignature(rawBody, signature, secretKey)) {
//     res.status(401).send("Invalid signature");
//     return;
//   }

//   let payload: PaystackWebhookPayload;
//   try {
//     payload = JSON.parse(rawBody.toString("utf8")) as PaystackWebhookPayload;
//   } catch {
//     res.status(400).send("Invalid JSON payload");
//     return;
//   }

//   const event = payload.event;
//   const data = payload.data;
//   const reference = data?.reference;

//   if (!reference) {
//     res.status(200).send("OK");
//     return;
//   }

//   try {
//     const order = await Order.findOne({ paymentReference: reference });

//     if (!order) {
//       console.warn(
//         `Paystack webhook: no order found for paymentReference=${reference}`,
//       );
//       res.status(200).send("Order not found");
//       return;
//     }

//     switch (event) {
//       case "charge.success": {
//         if (order.paymentStatus === "paid") {
//           res.status(200).send("Already paid");
//           return;
//         }

//         const expectedMinorAmount = Math.round(order.total * 100);
//         if (
//           typeof data?.amount !== "number" ||
//           data.amount < expectedMinorAmount
//         ) {
//           console.error(
//             `Amount mismatch for order ${order._id} (ref: ${reference}): expected ${expectedMinorAmount}, got ${data?.amount}`,
//           );
//           order.paymentStatus = "failed";
//           if (order.orderStatus === "pending") {
//             order.orderStatus = "failed";
//           }
//           await order.save();
//           res.status(200).send("Amount mismatch recorded");
//           return;
//         }

//         order.paymentStatus = "paid";
//         if (
//           order.orderStatus === "pending" ||
//           order.orderStatus === "abandoned"
//         ) {
//           order.orderStatus = "processing";
//         }
//         await order.save();

//         const delivery = (order as any).deliveryDetails ?? {};
//         const customerEmail = String(delivery.email ?? "").trim();
//         const createdAtDate = new Date((order as any).createdAt ?? Date.now());
//         const orderDate = createdAtDate.toLocaleDateString("en-NG");
//         const orderTime = createdAtDate.toLocaleTimeString("en-NG");
//         const orderNumber = order.paymentReference ?? reference;

//         // Group order items by vendor ID
//         const vendorGroups = new Map<string, VendorItemGroup>();
//         for (const item of order.items as any[]) {
//           if (!item.vendor) continue;
//           const vendorId = String(item.vendor);
//           const price = Number(item.price ?? 0);
//           const quantity = Number(item.quantity ?? 1);
//           const lineTotal = price * quantity;

//           const existing = vendorGroups.get(vendorId);
//           if (existing) {
//             existing.products.push({
//               productName: String(item.name ?? "Item"),
//               quantity,
//               price,
//             });
//             existing.subtotal += lineTotal;
//           } else {
//             vendorGroups.set(vendorId, {
//               vendorId,
//               products: [
//                 {
//                   productName: String(item.name ?? "Item"),
//                   quantity,
//                   price,
//                 },
//               ],
//               subtotal: lineTotal,
//             });
//           }
//         }

//         const vendorOrderEmails: Array<{ to: string; html: string }> = [];

//         for (const group of vendorGroups.values()) {
//           const vendor = await Vendor.findById(group.vendorId).lean();
//           if (!vendor?.email) {
//             console.warn(
//               `Vendor ${group.vendorId} missing or has no email for order ${order._id}`,
//             );
//             continue;
//           }

//           const vendorProductSubtotal = group.subtotal;
//           const vendorCommission = Math.round(
//             vendorProductSubtotal * VENDOR_COMMISSION_RATE,
//           );
//           const vendorPayout = vendorProductSubtotal - vendorCommission;

//           const vendorOrderEmailHtml = orderForVendors({
//             vendorName: String(vendor.businessName ?? "Vendor"),
//             orderNumber,
//             orderDate,
//             orderTime,
//             products: group.products,
//             vendorProductSubtotal,
//             vendorCommission,
//             vendorPayout,
//             customerName: String(delivery.fullName ?? "Customer"),
//             customerEmail,
//             customerPhone: String(delivery.phone ?? ""),
//             deliveryAddress: String(delivery.address ?? ""),
//             deliveryState: String(delivery.state ?? ""),
//             deliveryCity: String(delivery.city ?? ""),
//             paymentStatus: "Paid",
//             paymentReference: orderNumber,
//             deliveryFee: 0,
//             vendorDashboardUrl: "https://vexa-vendor.vercel.app/vendor/orders",
//           });

//           vendorOrderEmails.push({
//             to: String(vendor.email),
//             html: vendorOrderEmailHtml,
//           });
//         }

//         const mappedProducts = (order.items as any[]).map((item) => ({
//           productName: String(item.name ?? "Item"),
//           quantity: Number(item.quantity ?? 1),
//           price: Number(item.price ?? 0),
//         }));

//         const customerEmailHtml = orderConfirmationForCustomer({
//           customerName: String(delivery.fullName ?? "Customer"),
//           customerEmail,
//           orderNumber,
//           orderDate,
//           orderTime,
//           products: mappedProducts,
//           subtotal: order.total,
//           deliveryFee: 0,
//           total: order.total,
//           deliveryAddress: String(delivery.address ?? ""),
//           deliveryCity: String(delivery.city ?? ""),
//           deliveryState: String(delivery.state ?? ""),
//           deliveryInstructions: String(delivery.instructions ?? ""),
//           paymentStatus: order.paymentStatus,
//           paymentReference: orderNumber,
//           supportWhatsAppNumber: "2347035439642",
//           websiteUrl: "https://vexa-shop.vercel.app",
//           orderTrackingUrl: "https://vexa-shop.vercel.app/orders",
//         });

//         const adminEmailHtml = adminNewOrderEmail({
//           orderNumber,
//           orderDate,
//           orderTime,
//           customerName: String(delivery.fullName ?? "Customer"),
//           customerEmail,
//           customerPhone: String(delivery.phone ?? ""),
//           products: mappedProducts,
//           subtotal: order.total,
//           deliveryFee: 0,
//           total: order.total,
//           deliveryAddress: String(delivery.address ?? ""),
//           deliveryCity: String(delivery.city ?? ""),
//           deliveryState: String(delivery.state ?? ""),
//           deliveryInstructions: String(delivery.instructions ?? ""),
//           paymentStatus: "Paid",
//           paymentReference: orderNumber,
//           adminDashboardUrl: "https://vexa-admin.vercel.app/admin/orders",
//           websiteUrl: "https://vexa-shop.vercel.app",
//         });

//         const emailTasks: Array<Promise<unknown>> = [
//           ...vendorOrderEmails.map(({ to, html }) =>
//             sendEmail({
//               to,
//               subject: `New Order Received! 🎉 Order #${orderNumber} – FEXA`,
//               getHTML: html,
//             }),
//           ),
//           sendEmail({
//             to: "fexastore@gmail.com",
//             subject: `🔔 New FEXA Order - ${orderNumber}`,
//             getHTML: adminEmailHtml,
//           }),
//         ];

//         if (customerEmail) {
//           const recipientCustomerEmail =
//             customerEmail === "sharkollymofeoluwa@gmail.com"
//               ? "mofeoluwaadesanya@gmail.com"
//               : customerEmail;

//           emailTasks.push(
//             sendEmail({
//               to: recipientCustomerEmail,
//               subject: `Order Confirmation - ${orderNumber}`,
//               getHTML: customerEmailHtml,
//             }),
//           );
//         } else {
//           console.warn(
//             `Customer email missing on order ${order._id}; skipped customer email`,
//           );
//         }

//         const results = await Promise.allSettled(emailTasks);
//         results.forEach((result, idx) => {
//           if (result.status === "rejected") {
//             console.error(
//               `Failed sending post-payment email #${idx} for order ${order._id}:`,
//               result.reason,
//             );
//           }
//         });

//         res.status(200).send("Payment confirmed and emails processed");
//         return;
//       }

//       case "charge.failed": {
//         if (order.paymentStatus !== "paid") {
//           order.paymentStatus = "failed";
//           if (order.orderStatus === "pending") {
//             order.orderStatus = "failed";
//           }
//           await order.save();
//         }
//         res.status(200).send("Payment failed recorded");
//         return;
//       }

//       case "payment_request.pending":
//       case "charge.abandoned": {
//         if (order.paymentStatus === "pending") {
//           order.paymentStatus = "abandoned";
//           if (order.orderStatus === "pending") {
//             order.orderStatus = "abandoned";
//           }
//           await order.save();
//         }
//         res.status(200).send("Abandoned recorded");
//         return;
//       }

//       default: {
//         res.status(200).send("Ignored event");
//         return;
//       }
//     }
//   } catch (error) {
//     next(error)
//   }
// }

import crypto from "crypto";
import type { Request, Response, NextFunction } from "express";
import Order from "../models/Order";
import Vendor from "../models/Vendor";
import { orderForVendors } from "../templates/order.vendors";
import sendEmail from "../helpers/resend.helpers";
import { orderConfirmationForCustomer } from "../templates/order.user";
import { adminNewOrderEmail } from "../templates/order.admin";

interface PaystackWebhookPayload {
  event: string;
  data?: {
    reference?: string;
    transaction_reference?: string;
    amount?: number;
    refund_amount?: number;
    currency?: string;
    paid_at?: string | null;
    gateway_response?: string;
    metadata?: {
      orderId?: string;
      [key: string]: unknown;
    };
  };
}

interface VendorItemGroup {
  vendorId: string;
  products: Array<{
    productName: string;
    quantity: number;
    price: number;
  }>;
  subtotal: number;
}

const VENDOR_COMMISSION_RATE = 0.1; // 10% example - update to match FEXA's commission rate

function verifyPaystackSignature(
  rawBody: Buffer,
  signatureHeader: string | undefined,
  secret: string,
): boolean {
  if (!signatureHeader || !secret) return false;

  const computedHash = crypto
    .createHmac("sha512", secret)
    .update(rawBody)
    .digest("hex");

  const sigBuf = Buffer.from(signatureHeader, "utf8");
  const hashBuf = Buffer.from(computedHash, "utf8");

  if (sigBuf.length !== hashBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, hashBuf);
}

export async function handlePaystackWebhook(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) {
    console.error("PAYSTACK_SECRET_KEY is missing");
    res.status(500).send("Server configuration error");
    return;
  }

  const rawBody = Buffer.isBuffer(req.body)
    ? req.body
    : Buffer.from(JSON.stringify(req.body ?? ""), "utf8");

  const signature = req.header("x-paystack-signature");
  if (!verifyPaystackSignature(rawBody, signature, secretKey)) {
    res.status(401).send("Invalid signature");
    return;
  }

  let payload: PaystackWebhookPayload;
  try {
    payload = JSON.parse(rawBody.toString("utf8")) as PaystackWebhookPayload;
  } catch {
    res.status(400).send("Invalid JSON payload");
    return;
  }

  const event = payload.event;
  const data = payload.data;
  const reference = data?.reference;
  const lookupReference =
    (typeof data?.transaction_reference === "string" &&
      data.transaction_reference) ||
    reference;

  if (!lookupReference) {
    res.status(200).send("OK");
    return;
  }

  try {
    const order = await Order.findOne({ paymentReference: lookupReference });

    if (!order) {
      console.warn(
        `Paystack webhook: no order found for paymentReference=${lookupReference}`,
      );
      res.status(200).send("Order not found");
      return;
    }

    switch (event) {
      case "charge.success": {
        if (order.paymentStatus === "paid") {
          res.status(200).send("Already paid");
          return;
        }

        const expectedMinorAmount = Math.round(order.total * 100);
        if (
          typeof data?.amount !== "number" ||
          data.amount < expectedMinorAmount
        ) {
          console.error(
            `Amount mismatch for order ${order._id} (ref: ${lookupReference}): expected ${expectedMinorAmount}, got ${data?.amount}`,
          );
          order.paymentStatus = "failed";
          if (order.orderStatus === "pending") {
            order.orderStatus = "failed";
          }
          await order.save();
          res.status(200).send("Amount mismatch recorded");
          return;
        }

        order.paymentStatus = "paid";
        if (
          order.orderStatus === "pending" ||
          order.orderStatus === "abandoned"
        ) {
          order.orderStatus = "processing";
        }
        await order.save();

        const delivery = (order as any).deliveryDetails ?? {};
        const customerEmail = String(delivery.email ?? "").trim();
        const createdAtDate = new Date((order as any).createdAt ?? Date.now());
        const orderDate = createdAtDate.toLocaleDateString("en-NG");
        const orderTime = createdAtDate.toLocaleTimeString("en-NG");
        const orderNumber = order.paymentReference ?? lookupReference;

        // Group order items by vendor ID
        const vendorGroups = new Map<string, VendorItemGroup>();
        for (const item of order.items as any[]) {
          if (!item.vendor) continue;
          const vendorId = String(item.vendor);
          const price = Number(item.price ?? 0);
          const quantity = Number(item.quantity ?? 1);
          const lineTotal = price * quantity;

          const existing = vendorGroups.get(vendorId);
          if (existing) {
            existing.products.push({
              productName: String(item.name ?? "Item"),
              quantity,
              price,
            });
            existing.subtotal += lineTotal;
          } else {
            vendorGroups.set(vendorId, {
              vendorId,
              products: [
                {
                  productName: String(item.name ?? "Item"),
                  quantity,
                  price,
                },
              ],
              subtotal: lineTotal,
            });
          }
        }

        const vendorOrderEmails: Array<{ to: string; html: string }> = [];

        for (const group of vendorGroups.values()) {
          const vendor = await Vendor.findById(group.vendorId).lean();
          if (!vendor?.email) {
            console.warn(
              `Vendor ${group.vendorId} missing or has no email for order ${order._id}`,
            );
            continue;
          }

          const vendorProductSubtotal = group.subtotal;
          const vendorCommission = Math.round(
            vendorProductSubtotal * VENDOR_COMMISSION_RATE,
          );
          const vendorPayout = vendorProductSubtotal - vendorCommission;

          const vendorOrderEmailHtml = orderForVendors({
            vendorName: String(vendor.businessName ?? "Vendor"),
            orderNumber,
            orderDate,
            orderTime,
            products: group.products,
            vendorProductSubtotal,
            vendorCommission,
            vendorPayout,
            customerName: String(delivery.fullName ?? "Customer"),
            customerEmail,
            customerPhone: String(delivery.phone ?? ""),
            deliveryAddress: String(delivery.address ?? ""),
            deliveryState: String(delivery.state ?? ""),
            deliveryCity: String(delivery.city ?? ""),
            paymentStatus: "Paid",
            paymentReference: orderNumber,
            deliveryFee: 0,
            vendorDashboardUrl: "https://vexa-vendor.vercel.app/vendor/orders",
          });

          vendorOrderEmails.push({
            to: String(vendor.email),
            html: vendorOrderEmailHtml,
          });
        }

        const mappedProducts = (order.items as any[]).map((item) => ({
          productName: String(item.name ?? "Item"),
          quantity: Number(item.quantity ?? 1),
          price: Number(item.price ?? 0),
        }));

        const customerEmailHtml = orderConfirmationForCustomer({
          customerName: String(delivery.fullName ?? "Customer"),
          customerEmail,
          orderNumber,
          orderDate,
          orderTime,
          products: mappedProducts,
          subtotal: order.total,
          deliveryFee: 0,
          total: order.total,
          deliveryAddress: String(delivery.address ?? ""),
          deliveryCity: String(delivery.city ?? ""),
          deliveryState: String(delivery.state ?? ""),
          deliveryInstructions: String(delivery.instructions ?? ""),
          paymentStatus: order.paymentStatus,
          paymentReference: orderNumber,
          supportWhatsAppNumber: "2347035439642",
          websiteUrl: "https://vexa-shop.vercel.app",
          orderTrackingUrl: "https://vexa-shop.vercel.app/orders",
        });

        const adminEmailHtml = adminNewOrderEmail({
          orderNumber,
          orderDate,
          orderTime,
          customerName: String(delivery.fullName ?? "Customer"),
          customerEmail,
          customerPhone: String(delivery.phone ?? ""),
          products: mappedProducts,
          subtotal: order.total,
          deliveryFee: 0,
          total: order.total,
          deliveryAddress: String(delivery.address ?? ""),
          deliveryCity: String(delivery.city ?? ""),
          deliveryState: String(delivery.state ?? ""),
          deliveryInstructions: String(delivery.instructions ?? ""),
          paymentStatus: "Paid",
          paymentReference: orderNumber,
          adminDashboardUrl: "https://vexa-admin.vercel.app/admin/orders",
          websiteUrl: "https://vexa-shop.vercel.app",
        });

        const emailTasks: Array<Promise<unknown>> = [
          ...vendorOrderEmails.map(({ to, html }) =>
            sendEmail({
              to,
              subject: `New Order Received! 🎉 Order #${orderNumber} – FEXA`,
              getHTML: html,
            }),
          ),
          sendEmail({
            to: "fexastore@gmail.com",
            subject: `🔔 New FEXA Order - ${orderNumber}`,
            getHTML: adminEmailHtml,
          }),
        ];

        if (customerEmail) {
          const recipientCustomerEmail =
            customerEmail === "sharkollymofeoluwa@gmail.com"
              ? "mofeoluwaadesanya@gmail.com"
              : customerEmail;

          emailTasks.push(
            sendEmail({
              to: recipientCustomerEmail,
              subject: `Order Confirmation - ${orderNumber}`,
              getHTML: customerEmailHtml,
            }),
          );
        } else {
          console.warn(
            `Customer email missing on order ${order._id}; skipped customer email`,
          );
           res
            .status(401)
            .json({
              message: `Customer email missing on order ${order._id}; skipped customer email`,
              success: false,
            });
        }

        const results = await Promise.allSettled(emailTasks);
        results.forEach((result, idx) => {
          if (result.status === "rejected") {
            console.error(
              `Failed sending post-payment email #${idx} for order ${order._id}:`,
              result.reason,
            );
            return res.status(404).json({
              message: `Failed sending post-payment email #${idx} for order ${order._id}:`,
              reason: result.reason,
              success: false,
            });
          }
        });

        res.status(200).json({
          message: `Payment confirmed and emails processed`,
          success: true,
        });
        return;
      }

      case "charge.failed": {
        if (order.paymentStatus !== "paid") {
          order.paymentStatus = "failed";
          if (order.orderStatus === "pending") {
            order.orderStatus = "failed";
          }
          await order.save();
        }
        res
          .status(200)
          .json({ message: `Payment failed recorded`, success: true });
        return;
      }

      case "payment_request.pending":
      case "charge.abandoned": {
        if (order.paymentStatus === "pending") {
          order.paymentStatus = "abandoned";
          if (order.orderStatus === "pending") {
            order.orderStatus = "abandoned";
          }
          await order.save();
        }
        res.status(200).json({ message: `Abandoned Recorded`, success: true });
        return;
      }

      case "refund.processed": {
        (order as any).paymentStatus = "refunded";
        if (order.orderStatus !== "delivered") {
          order.orderStatus = "cancelled";
        }
        await order.save();
        res.status(200).json({ message: `Refund processed`, success: true });
        return;
      }

      case "refund.pending":
      case "refund.needs-attention":
      case "refund.failed": {
        console.warn(
          `Paystack refund event "${event}" for order ${order._id} (ref: ${lookupReference}, refundRef: ${reference ?? "n/a"})`,
        );
        res
          .status(200)
          .json({ message: `Refund event ${event} recorded`, success: true });
        return;
      }

      default: {
        res.status(200).send("Ignored event");
        return;
      }
    }
  } catch (error) {
    next(error);
  }
}
