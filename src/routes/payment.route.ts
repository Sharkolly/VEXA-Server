
import { token_verify } from "../middlewares/token_verify.middleware";
import express from "express";
// import crypto from "crypto";
// import Order from "../models/Order";
import { verifyReference } from "../controllers/verifyReference.controller";
const router = express.Router();

// /**
//  * Verify that the webhook really came from Paystack.
//  *
//  * New signature:
//  * Paystack-Signature
//  *
//  * Legacy signature:
//  * x-paystack-signature
//  */
// function verifyPaystackSignature(req: Request) {
//   const rawBody = req.body;

//   if (!Buffer.isBuffer(rawBody)) {
//     return false;
//   }

//   // New signing secret from Paystack dashboard
//   const signingSecret = process.env.PAYSTACK_WEBHOOK_SECRET;

//   const newSignature =
//     req.headers["paystack-signature"];

//   if (signingSecret && newSignature) {
//     const parts = newSignature.split(",");

//     const timestampPart = parts.find((part) =>
//       part.trim().startsWith("t=")
//     );

//     const timestamp = timestampPart
//       ?.trim()
//       .slice(2);

//     if (!timestamp || !/^\d+$/.test(timestamp)) {
//       return false;
//     }

//     // Reject old or future-dated requests
//     const currentTime = Math.floor(Date.now() / 1000);

//     if (
//       Math.abs(currentTime - Number(timestamp)) > 300
//     ) {
//       return false;
//     }

//     const signatures = parts
//       .filter((part) => part.trim().startsWith("v1="))
//       .map((part) => part.trim().slice(3));

//     const expectedSignature = crypto
//       .createHmac("sha512", signingSecret)
//       .update(`${timestamp}.`)
//       .update(rawBody)
//       .digest("hex");

//     for (const signatureEntry of signatures) {
//       // New format: keyId:signature
//       const signature = signatureEntry.split(":").pop();

//       if (
//         !signature ||
//         !/^[a-f0-9]{128}$/i.test(signature)
//       ) {
//         continue;
//       }

//       const expectedBuffer = Buffer.from(
//         expectedSignature,
//         "hex"
//       );

//       const receivedBuffer = Buffer.from(
//         signature,
//         "hex"
//       );

//       if (
//         expectedBuffer.length === receivedBuffer.length &&
//         crypto.timingSafeEqual(
//           expectedBuffer,
//           receivedBuffer
//         )
//       ) {
//         return true;
//       }
//     }

//     return false;
//   }

//   // Old Paystack signature
//   const oldSignature =
//     req.headers["x-paystack-signature"];

//   const secretKey = process.env.PAYSTACK_SECRET_KEY;

//   if (!oldSignature || !secretKey) {
//     return false;
//   }

//   const expectedOldSignature = crypto
//     .createHmac("sha512", secretKey)
//     .update(rawBody)
//     .digest("hex");

//   if (!/^[a-f0-9]{128}$/i.test(oldSignature)) {
//     return false;
//   }

//   const expectedBuffer = Buffer.from(
//     expectedOldSignature,
//     "hex"
//   );

//   const receivedBuffer = Buffer.from(
//     oldSignature,
//     "hex"
//   );

//   return (
//     expectedBuffer.length === receivedBuffer.length &&
//     crypto.timingSafeEqual(
//       expectedBuffer,
//       receivedBuffer
//     )
//   );
// }

// /**
//  * Ask Paystack directly whether the transaction succeeded.
//  */
// async function verifyTransaction(reference) {
//   const response = await fetch(
//     `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
//     {
//       method: "GET",
//       headers: {
//         Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
//         "Content-Type": "application/json",
//       },
//     }
//   );

//   const result = await response.json();

//   if (!response.ok || !result.status) {
//     throw new Error(
//       result.message || "Paystack verification failed"
//     );
//   }

//   return result.data;
// }

// /**
//  * Paystack webhook endpoint
//  */
// router.post(
//   "/",
//   express.raw({ type: "application/json" }),
//   async (req, res) => {
//     // 1. Verify signature
//     if (!verifyPaystackSignature(req)) {
//       console.error("Invalid Paystack webhook signature");
//       return res.sendStatus(401);
//     }

//     // 2. Convert raw JSON into an object
//     let event;

//     try {
//       event = JSON.parse(req.body.toString("utf8"));
//     } catch {
//       return res.sendStatus(400);
//     }

//     const eventName = event.event;
//     const data = event.data;

//     console.log("Paystack event received:", eventName);

//     try {
//       // 3. Handle successful payment
//       if (eventName === "charge.success") {
//         const reference = data.reference;

//         if (!reference) {
//           return res.sendStatus(400);
//         }

//         // Confirm with Paystack's API
//         const transaction =
//           await verifyTransaction(reference);

//         if (transaction.status !== "success") {
//           return res.sendStatus(200);
//         }

//         // Find the FEXA order
//         const order = await Order.findOne({
//           paystackReference: reference,
//         });

//         if (!order) {
//           console.error(
//             "FEXA order not found:",
//             reference
//           );

//           // Return 200 to avoid endless retries
//           // after logging the missing order.
//           return res.sendStatus(200);
//         }

//         // Confirm amount and currency
//         if (
//           transaction.amount !== order.amountKobo ||
//           transaction.currency !== order.currency
//         ) {
//           console.error(
//             "Payment amount or currency mismatch:",
//             reference
//           );

//           return res.sendStatus(200);
//         }

//         // Prevent duplicate webhook processing
//         if (order.paymentStatus === "successful") {
//           return res.sendStatus(200);
//         }

//         order.paymentStatus = "successful";
//         order.paystackTransactionId =
//           transaction.id;
//         order.paidAt = new Date(
//           transaction.paid_at || Date.now()
//         );

//         await order.save();
//       }

//       // 4. Handle failed payment
//       else if (eventName === "charge.failed") {
//         const reference = data.reference;

//         if (reference) {
//           await Order.findOneAndUpdate(
//             {
//               paystackReference: reference,
//               paymentStatus: "pending",
//             },
//             {
//               $set: {
//                 paymentStatus: "failed",
//               },
//             }
//           );
//         }
//       }

//       // 5. Handle refunds
//       else if (
//         eventName === "refund.pending" ||
//         eventName === "refund.processing"
//       ) {
//         const reference =
//           data.transaction?.reference ||
//           data.reference;

//         if (reference) {
//           await Order.findOneAndUpdate(
//             { paystackReference: reference },
//             {
//               $set: {
//                 paymentStatus: "refund_pending",
//               },
//             }
//           );
//         }
//       }

//       else if (eventName === "refund.processed") {
//         const reference =
//           data.transaction?.reference ||
//           data.reference;

//         if (reference) {
//           await Order.findOneAndUpdate(
//             { paystackReference: reference },
//             {
//               $set: {
//                 paymentStatus: "refunded",
//                 refundedAt: new Date(),
//               },
//             }
//           );
//         }
//       }

//       else if (eventName === "refund.failed") {
//         const reference =
//           data.transaction?.reference ||
//           data.reference;

//         if (reference) {
//           await Order.findOneAndUpdate(
//             { paystackReference: reference },
//             {
//               $set: {
//                 paymentStatus: "successful",
//               },
//             }
//           );
//         }
//       }

//       // 6. Handle dispute
//       else if (eventName === "charge.dispute.create") {
//         const reference =
//           data.transaction?.reference ||
//           data.reference;

//         if (reference) {
//           await Order.findOneAndUpdate(
//             { paystackReference: reference },
//             {
//               $set: {
//                 paymentStatus: "disputed",
//               },
//             }
//           );
//         }
//       }

//       // Other events are acknowledged but ignored
//       return res.sendStatus(200);
//     } catch (error) {
//       console.error("Webhook processing error:", error);

//       // 500 tells Paystack to retry
//       return res.sendStatus(500);
//     }
//   }
// );

router.get('/verify/:reference', token_verify,  verifyReference)

export default router;
