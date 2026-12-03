import axios from "axios";
import Order from "../models/Order";
import { Response, Request, NextFunction } from "express";
interface PopulatedVendor {
  _id: string;
  name: string;
  email: string;
}

interface PopulatedOrderItem {
  vendor: PopulatedVendor;
  name: string;
  price: number;
  quantity: number;
}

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
    }).populate("items.vendor", "firstName lastName email phoneNumber");

    if (!order) {
      return res
        .status(404)
        .json({ message: "Order not found", status: false });
    }

    const items = order.items as unknown as PopulatedOrderItem[];

    const vendorGroups = new Map<
      string,
      {
        vendor: PopulatedVendor;
        products: PopulatedOrderItem[];
        subtotal: number;
      }
    >();

    function calculateVendorDeliveryFee(_id: string): number {
      throw new Error("Function not implemented.");
    }

    // Group order items by vendor
    for (const item of items) {
      if (!item.vendor) {
        throw new Error("Order item has no vendor");
      }

      const vendorId = item.vendor._id.toString();

      if (!vendorGroups.has(vendorId)) {
        vendorGroups.set(vendorId, {
          vendor: item.vendor,
          products: [],
          subtotal: 0,
        });
      }

      const group = vendorGroups.get(vendorId)!;

      group.products.push(item);

      group.subtotal += item.price * item.quantity;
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
// import axios from "axios";
// import Order from "../models/Order";
// import { Response, Request, NextFunction } from "express";
// import { orderForVendors } from "../templates/order.vendors";
// import sendEmail from "../helpers/resend.helpers";
// import { orderConfirmationForCustomer } from "../templates/order.user";
// import { adminNewOrderEmail } from "../templates/order.admin";

// interface PopulatedVendor {
//   _id: string;
//   name: string;
//   email: string;
// }

// interface PopulatedOrderItem {
//   vendor: PopulatedVendor;
//   name: string;
//   price: number;
//   quantity: number;
// }

// export const verifyReference = async (
//   req: Request,
//   res: Response,
//   next: NextFunction,
// ) => {
//   const { user } = req;

//   if (!user) {
//     return res.status(401).json({
//       message: "Unauthorized",
//       status: false,
//     });
//   }
//   const { reference } = req.params;

//   try {
//     const response = await axios.get(
//       `https://api.paystack.co/transaction/verify/${reference}`,
//       {
//         headers: {
//           Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
//         },
//       },
//     );

//     const order = await Order.findOne({
//       paymentReference: reference,
//     }).populate("items.vendor", "firstName lastName email phoneNumber");

//     if (!order) {
//       return res
//         .status(404)
//         .json({ message: "Order not found", status: false });
//     }

//     const items = order.items as unknown as PopulatedOrderItem[];

//     const vendorGroups = new Map<
//       string,
//       {
//         vendor: PopulatedVendor;
//         products: PopulatedOrderItem[];
//         subtotal: number;
//       }
//     >();

//     function calculateVendorDeliveryFee(_id: string): number {
//       throw new Error("Function not implemented.");
//     }

//     // Group order items by vendor
//     for (const item of items) {
//       if (!item.vendor) {
//         throw new Error("Order item has no vendor");
//       }

//       const vendorId = item.vendor._id.toString();

//       if (!vendorGroups.has(vendorId)) {
//         vendorGroups.set(vendorId, {
//           vendor: item.vendor,
//           products: [],
//           subtotal: 0,
//         });
//       }

//       const group = vendorGroups.get(vendorId)!;

//       group.products.push(item);

//       group.subtotal += item.price * item.quantity;
//     }
//     const vendorOrderEmails: Array<{ to: string; html: string }> = [];

//     for (const [, group] of vendorGroups) {
//       const vendor = group.vendor;

//       const vendorProductSubtotal = group.subtotal;

//       const calculateVendorCommission = (subtotal: number): number => {
//         return subtotal / 10;
//       };

//       const vendorCommission = calculateVendorCommission(vendorProductSubtotal);

//       const vendorPayout = vendorProductSubtotal - vendorCommission;

//       const vendorOrderEmailHtml = orderForVendors({
//         vendorName: vendor.name,
//         orderNumber: order.paymentReference ?? reference,
//         orderDate: new Date(order.createdAt).toLocaleDateString("en-NG"),
//         orderTime: new Date(order.createdAt).toLocaleTimeString("en-NG"),

//         products: group.products.map((item) => ({
//           productName: item.name,
//           quantity: item.quantity,
//           price: item.price,
//         })),

//         vendorProductSubtotal,
//         vendorCommission,
//         vendorPayout,

//         customerName: String(
//           (order as any).deliveryDetails.fullName ?? "Customer",
//         ),
//         customerEmail: String((order as any).deliveryDetails.email ?? ""),
//         customerPhone: String((order as any).deliveryDetails.phone ?? ""),
//         deliveryAddress: String((order as any).deliveryDetails.address ?? ""),
//         deliveryState: String((order as any).deliveryDetails.state ?? ""),
//         deliveryCity: String((order as any).deliveryDetails.city ?? ""),
//         // deliveryInstructions: order.deliveryInstructions,

//         paymentStatus: "Paid",
//         paymentReference: order.paymentReference ?? reference,
//         // deliveryFee: calculateVendorDeliveryFee(vendor._id),

//         deliveryFee: 0,

//         vendorDashboardUrl: "https://vexa-vendor.vercel.app/vendor/orders",
//       });

//       vendorOrderEmails.push({ to: vendor.email, html: vendorOrderEmailHtml });
//     }

//     const customerEmailHtml = orderConfirmationForCustomer({
//       customerName: String(
//         (order as any).deliveryDetails.fullName ?? "Customer",
//       ),
//       customerEmail: String((order as any).deliveryDetails.email ?? ""),

//       orderNumber: order.paymentReference ?? reference,
//       orderDate: new Date(order.createdAt).toLocaleDateString("en-NG"),
//       orderTime: new Date(order.createdAt).toLocaleTimeString("en-NG"),

//       products: order.items.map((item: any) => ({
//         productName: item.name,
//         quantity: item.quantity,
//         price: item.price,
//       })),

//       subtotal: order.total,
//       // deliveryFee: order.deliveryFee,
//       deliveryFee: 0,
//       // total: order.total + order.deliveryFee,
//       total: order.total,

//       deliveryAddress: String((order as any).deliveryDetails.address ?? ""),
//       deliveryCity: String((order as any).deliveryDetails.city ?? ""),
//       deliveryState: String((order as any).deliveryDetails.state ?? ""),

//       deliveryInstructions: String(
//         (order as any).deliveryDetails.instructions ?? "",
//       ),

//       paymentStatus: order.paymentStatus,
//       paymentReference: order.paymentReference ?? reference,

//       supportWhatsAppNumber: "2347035439642",
//       websiteUrl: "https://vexa-shop.vercel.app",
//       orderTrackingUrl: "https://vexa-shop.vercel.app/orders",
//     });

//     const customerEmail = (order as any).deliveryDetails?.email?.trim();

//     if (!customerEmail) {
//       throw new Error("Customer email is missing from order delivery details");
//     }

//     const adminEmailHtml = adminNewOrderEmail({
//       orderNumber: order.paymentReference ?? reference,
//       orderDate: new Date(order.createdAt).toLocaleDateString("en-NG"),
//       orderTime: new Date(order.createdAt).toLocaleTimeString("en-NG"),
//       customerName: String(
//         (order as any).deliveryDetails.fullName ?? "Customer",
//       ),
//       customerEmail: customerEmail,
//       customerPhone: String((order as any).deliveryDetails.phone ?? ""),
//       products: order.items.map((item: any) => ({
//         productName: item.name,
//         quantity: item.quantity,
//         price: item.price,
//       })),
//       subtotal: order.total,
//       deliveryFee: 0,
//       total: order.total,
//       deliveryAddress: String((order as any).deliveryDetails.address ?? ""),
//       deliveryCity: String((order as any).deliveryDetails.city ?? ""),
//       deliveryState: String((order as any).deliveryDetails.state ?? ""),
//       deliveryInstructions: String(
//         (order as any).deliveryDetails.instructions ?? "",
//       ),
//       paymentStatus: "Paid",
//       paymentReference: order.paymentReference ?? reference,
//       adminDashboardUrl: "https://vexa-admin.vercel.app/admin/orders",
//       websiteUrl: "https://vexa-shop.vercel.app",
//     });

//     if (order.paymentStatus === "paid") {
//       return res.status(200).json({ message: "paid", status: true });
//     }

//     if (response.data.data.status == "success") {
//       order.paymentStatus = "paid";
//       order.orderStatus = "processing";

//       await order.save();

//       // await Promise.all([
//       //   ...vendorOrderEmails.map(({ to, html }) =>
//       //     sendEmail({
//       //       to,
//       //       subject: `New Order Received! 🎉 Order #${order.paymentReference ?? reference} – FEXA`,
//       //       getHTML: html,
//       //     }),
//       //   ),
//       //   sendEmail({
//       //     to:
//       //       customerEmail === "sharkollymofeoluwa@gmail.com"
//       //         ? "mofeoluwaadesanya@gmail.com"
//       //         : customerEmail,
//       //     subject: `Order Confirmation - ${order.paymentReference ?? reference}`,
//       //     getHTML: customerEmailHtml,
//       //   }),

//       //   sendEmail({
//       //     to: "fexastore@gmail.com",
//       //     subject: `🔔 New FEXA Order - ${order.paymentReference ?? reference}`,
//       //     getHTML: adminEmailHtml,
//       //   }),
//       // ]);
//     } else if (
//       response.data.data.status == "pending" ||
//       response.data.data.status == "processing" ||
//       response.data.data.status == "ongoing"
//     ) {
//       order.paymentStatus = "pending";
//       order.orderStatus = "pending";

//       await order.save();
//     } else {
//       order.paymentStatus = response.data.data.status;
//       order.orderStatus = "cancelled";
//       await order.save();
//     }

//     return res
//       .status(200)
//       .json({ message: response.data.data.status, status: true });
//   } catch (err) {
//     next(err);
//   }
// };
