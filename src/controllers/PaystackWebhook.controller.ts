import crypto from "crypto";
import type { Request, Response } from "express";
import Order from "../models/Order"; // Adjust path to your Order model

interface PaystackWebhookPayload {
  event: string;
  data?: {
    reference?: string;
    amount?: number; // In minor units (e.g., kobo)
    currency?: string;
    paid_at?: string | null;
    gateway_response?: string;
    metadata?: {
      orderId?: string;
      [key: string]: unknown;
    };
  };
}

function verifyPaystackSignature(rawBody: Buffer, signatureHeader: string | undefined, secret: string): boolean {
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

export async function handlePaystackWebhook(req: Request, res: Response): Promise<void> {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) {
    console.error("PAYSTACK_SECRET_KEY is missing");
    res.status(500).json({message:"Server configuration error"});
    return;
  }

  // req.body must be a Buffer via express.raw({ type: 'application/json' })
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

  if (!reference) {
    // Acknowledge events without a transaction reference
    res.status(200).send("OK");
    return;
  }

  try {
    const order = await Order.findOne({ paymentReference: reference });

    if (!order) {
      console.warn(`Paystack webhook: no order found for paymentReference=${reference}`);
      res.status(200).send("Order not found");
      return;
    }

    switch (event) {
      case "charge.success": {
        // Idempotency guard: do not downgrade or re-run paid logic
        if (order.paymentStatus === "paid") {
          res.status(200).send("Already paid");
          return;
        }

        const expectedMinorAmount = Math.round(order.total * 100);
        if (typeof data?.amount !== "number" || data.amount < expectedMinorAmount) {
          console.error(
            `Amount mismatch for order ${order._id} (ref: ${reference}): expected ${expectedMinorAmount}, got ${data?.amount}`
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
        if (order.orderStatus === "pending" || order.orderStatus === "abandoned") {
          order.orderStatus = "processing";
        }
        await order.save();

        // Optional: trigger order confirmation email, inventory deduction, or vendor notification here
        res.status(200).send("Payment confirmed");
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
        res.status(200).send("Payment failed recorded");
        return;
      }

      // Paystack sends payment_session.pending / abandoned or transaction events depending on flow;
      // handle explicit abandoned status if your integration emits it
      case "payment_request.pending":
      case "charge.abandoned": {
        if (order.paymentStatus === "pending") {
          order.paymentStatus = "abandoned";
          if (order.orderStatus === "pending") {
            order.orderStatus = "abandoned";
          }
          await order.save();
        }
        res.status(200).send("Abandoned recorded");
        return;
      }

      default: {
        res.status(200).send("Ignored event");
        return;
      }
    }
  } catch (error) {
    console.error("Paystack webhook error:", error);
    // Returning 500 prompts Paystack to retry transient DB failures
    res.status(500).send("Webhook processing error");
  }
}