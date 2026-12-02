
export interface CustomerOrderProduct {
  productName: string;
  quantity: number;
  price: number;
}

export interface CustomerOrderEmailParams {
  customerName: string;
  customerEmail: string;

  orderNumber: string;
  orderDate: string;
  orderTime: string;

  products: CustomerOrderProduct[];

  subtotal: number;
  deliveryFee: number;
  total: number;

  deliveryAddress: string;
  deliveryCity: string;
  deliveryState: string;
  deliveryInstructions?: string;

  paymentStatus: string;
  paymentReference: string;
 
  supportWhatsAppNumber: string;
  websiteUrl: string;
  orderTrackingUrl?: string;

  currentYear?: number;
}

export function orderConfirmationForCustomer({
  customerName,
  customerEmail,
  orderNumber,
  orderDate,
  orderTime,
  products,
  subtotal,
  deliveryFee,
  total,
  deliveryAddress,
  deliveryCity,
  deliveryState,
  deliveryInstructions,
  paymentStatus,
  paymentReference,
  supportWhatsAppNumber,
  websiteUrl,
  orderTrackingUrl,
  currentYear = new Date().getFullYear(),
}: CustomerOrderEmailParams): string {

  // Prevent HTML injection
  const escapeHtml = (value: string | number) =>
    String(value).replace(/[&<>"']/g, (char) => {
      const entities: Record<string, string> = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      };

      return entities[char];
    });

  // Format Nigerian Naira
  const formatNaira = (amount: number) =>
    new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 2,
    }).format(amount);

  // Allow only safe HTTP/HTTPS links
  const safeUrl = (value: string): string => {
    try {
      const url = new URL(value);

      if (!["http:", "https:"].includes(url.protocol)) {
        return "#";
      }

      return escapeHtml(url.toString());
    } catch {
      return "#";
    }
  };

  // Convert Nigerian phone numbers to WhatsApp format
  const formatWhatsAppNumber = (phone: string): string => {
    const digits = phone.replace(/\D/g, "");

    if (digits.startsWith("0")) {
      return `234${digits.slice(1)}`;
    }

    return digits;
  };

  const whatsappNumber = formatWhatsAppNumber(
    supportWhatsAppNumber
  );

  const whatsappMessage =
    `Hello FEXA Support, I need assistance with my order ${orderNumber}.`;

  const whatsappLink =
    `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
      whatsappMessage
    )}`;

  // Generate products dynamically
  const productRows = products
    .map(
      (item) => `
        <tr>
          <td style="padding:14px 10px; border-bottom:1px solid #e5e7eb; color:#374151; font-size:14px;">
            ${escapeHtml(item.productName)}
          </td>

          <td align="center" style="padding:14px 10px; border-bottom:1px solid #e5e7eb; color:#374151; font-size:14px;">
            ${escapeHtml(item.quantity)}
          </td>

          <td align="right" style="padding:14px 10px; border-bottom:1px solid #e5e7eb; color:#374151; font-size:14px;">
            ${escapeHtml(formatNaira(item.price))}
          </td>

          <td align="right" style="padding:14px 10px; border-bottom:1px solid #e5e7eb; color:#111827; font-size:14px; font-weight:600;">
            ${escapeHtml(formatNaira(item.price * item.quantity))}
          </td>
        </tr>
      `
    )
    .join("");

  const trackingSection = orderTrackingUrl
    ? `
      <div style="text-align:center; margin:25px 0;">
        <a
          href="${safeUrl(orderTrackingUrl)}"
          target="_blank"
          style="display:inline-block; background:#059669; color:#ffffff; text-decoration:none; padding:14px 28px; border-radius:7px; font-size:14px; font-weight:600;"
        >
          Track Your Order
        </a>
      </div>
    `
    : "";

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>FEXA Order Confirmation</title>
</head>

<body style="margin:0; padding:0; background:#f3f4f6; font-family:Arial, Helvetica, sans-serif; color:#111827;">

  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f3f4f6; padding:30px 12px;">
    <tr>
      <td align="center">

        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:650px; background:#ffffff; border-radius:10px; overflow:hidden;">

<tr style="border-bottom:1px solid #e5e7eb; background-color: #05573d;">
            <td align="center" style="padding: 28px 20px 18px;">
                <img
                  src="https://res.cloudinary.com/daqmey5dq/image/upload/v1791611726/fexa-logo.svg"
                  alt="FEXA"
                  width="140"
                  style="
                    display: block;
                    width: 140px;
                    max-width: 100%;
                    height: auto;
                    border: 0;
                  "
                />
                  <p style="margin:8px 0 0; color:#d1fae5; font-size:13px;">
                Your Marketplace. Your Convenience.
              </p>
              </td>
            </tr>

          <!-- GREETING -->
          <tr>
            <td style="padding:30px 25px 15px;">

              <h2 style="margin:0 0 12px; color:#111827; font-size:22px;">
                Thank You for Your Order!
              </h2>

              <p style="margin:0 0 15px; color:#4b5563; font-size:14px; line-height:1.7;">
                Hello ${escapeHtml(customerName)},
              </p>

              <p style="margin:0; color:#4b5563; font-size:14px; line-height:1.8;">
                Thank you for shopping with FEXA. We've received your order and are excited to get your items to you.
                Below is a summary of your purchase and delivery information. Please review the details carefully.
              </p>

            </td>
          </tr>

          <!-- ORDER REFERENCE -->
          <tr>
            <td style="padding:15px 25px;">

              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#ecfdf5; border:1px solid #a7f3d0; border-radius:8px;">
                <tr>
                  <td style="padding:18px;">

                    <p style="margin:0 0 8px; color:#065f46; font-size:12px; font-weight:600; text-transform:uppercase;">
                      Order Reference
                    </p>

                    <h3 style="margin:0 0 12px; color:#064e3b; font-size:19px;">
                      ${escapeHtml(orderNumber)}
                    </h3>

                    <p style="margin:0 0 5px; color:#374151; font-size:13px;">
                      <strong>Order Date:</strong> ${escapeHtml(orderDate)}
                    </p>

                    <p style="margin:0; color:#374151; font-size:13px;">
                      <strong>Order Time:</strong> ${escapeHtml(orderTime)}
                    </p>

                  </td>
                </tr>
              </table>

            </td>
          </tr>

          <!-- PRODUCTS -->
          <tr>
            <td style="padding:20px 25px 10px;">

              <h3 style="margin:0 0 15px; color:#111827; font-size:17px;">
                Your Order Summary
              </h3>

              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">

                <thead>
                  <tr style="background:#f9fafb;">
                    <th align="left" style="padding:12px 10px; color:#6b7280; font-size:11px; text-transform:uppercase;">
                      Product
                    </th>

                    <th align="center" style="padding:12px 5px; color:#6b7280; font-size:11px; text-transform:uppercase;">
                      Qty
                    </th>

                    <th align="right" style="padding:12px 5px; color:#6b7280; font-size:11px; text-transform:uppercase;">
                      Price
                    </th>

                    <th align="right" style="padding:12px 5px; color:#6b7280; font-size:11px; text-transform:uppercase;">
                      Total
                    </th>
                  </tr>
                </thead>

                <tbody>
                  ${productRows}
                </tbody>

              </table>

            </td>
          </tr>

          <!-- PAYMENT BREAKDOWN -->
          <tr>
            <td style="padding:15px 25px;">

              <table width="100%" cellpadding="0" cellspacing="0" border="0">

                <tr>
                  <td style="padding:9px 0; color:#6b7280; font-size:14px;">
                    Subtotal
                  </td>

                  <td align="right" style="padding:9px 0; color:#374151; font-size:14px;">
                    ${escapeHtml(formatNaira(subtotal))}
                  </td>
                </tr>

                <tr>
                  <td style="padding:9px 0; color:#6b7280; font-size:14px;">
                    Delivery Fee
                  </td>

                  <td align="right" style="padding:9px 0; color:#374151; font-size:14px;">
                    ${escapeHtml(formatNaira(deliveryFee))}
                  </td>
                </tr>

                <tr>
                  <td colspan="2" style="border-top:1px solid #e5e7eb; padding-top:12px;"></td>
                </tr>

                <tr>
                  <td style="padding:8px 0; color:#111827; font-size:16px; font-weight:700;">
                    Total Amount
                  </td>

                  <td align="right" style="padding:8px 0; color:#059669; font-size:19px; font-weight:700;">
                    ${escapeHtml(formatNaira(total))}
                  </td>
                </tr>

              </table>

            </td>
          </tr>

          <!-- DELIVERY INFORMATION -->
          <tr>
            <td style="padding:15px 25px;">

              <h3 style="margin:0 0 15px; color:#111827; font-size:17px;">
                Delivery Information
              </h3>

              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f9fafb; border-radius:8px;">

                <tr>
                  <td style="padding:16px;">

                    <p style="margin:0 0 12px; color:#6b7280; font-size:12px;">
                      DELIVERY ADDRESS
                    </p>

                    <p style="margin:0 0 14px; color:#111827; font-size:14px; line-height:1.7;">
                      ${escapeHtml(deliveryAddress)}
                    </p>

                    <p style="margin:0 0 8px; color:#374151; font-size:13px;">
                      <strong>City:</strong> ${escapeHtml(deliveryCity)}
                    </p>

                    <p style="margin:0 0 8px; color:#374151; font-size:13px;">
                      <strong>State:</strong> ${escapeHtml(deliveryState)}
                    </p>

                    ${
                      deliveryInstructions
                        ? `
                          <p style="margin:12px 0 0; color:#374151; font-size:13px; line-height:1.7;">
                            <strong>Delivery Instructions:</strong><br>
                            ${escapeHtml(deliveryInstructions)}
                          </p>
                        `
                        : ""
                    }

                  </td>
                </tr>

              </table>

            </td>
          </tr>

          <!-- CUSTOMER INFORMATION -->
          <tr>
            <td style="padding:15px 25px;">

              <h3 style="margin:0 0 15px; color:#111827; font-size:17px;">
                Customer Information
              </h3>

              <p style="margin:0 0 9px; color:#374151; font-size:14px;">
                <strong>Name:</strong> ${escapeHtml(customerName)}
              </p>

              <p style="margin:0; color:#374151; font-size:14px;">
                <strong>Email:</strong> ${escapeHtml(customerEmail)}
              </p>

            </td>
          </tr>

          <!-- PAYMENT INFORMATION -->
          <tr>
            <td style="padding:15px 25px;">

              <h3 style="margin:0 0 15px; color:#111827; font-size:17px;">
                Payment Information
              </h3>

              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f9fafb; border-radius:8px;">

                <tr>
                  <td style="padding:15px;">

                    <p style="margin:0 0 10px; color:#374151; font-size:13px;">
                      <strong>Payment Status:</strong>
                      ${escapeHtml(paymentStatus)}
                    </p>

                    <p style="margin:0; color:#374151; font-size:13px; word-break:break-all;">
                      <strong>Payment Reference:</strong>
                      ${escapeHtml(paymentReference)}
                    </p>

                  </td>
                </tr>

              </table>

            </td>
          </tr>

          <!-- TRACKING BUTTON -->
          <tr>
            <td style="padding:0 25px;">
              ${trackingSection}
            </td>
          </tr>

          <!-- WHATSAPP SUPPORT -->
          <tr>
            <td style="padding:20px 25px;">

              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#ecfdf5; border:1px solid #a7f3d0; border-radius:8px;">

                <tr>
                  <td style="padding:20px; text-align:center;">

                    <h3 style="margin:0 0 10px; color:#065f46; font-size:17px;">
                      Need Help With Your Order?
                    </h3>

                    <p style="margin:0 0 18px; color:#374151; font-size:13px; line-height:1.7;">
                      Our customer support team is available to assist you with questions about your order, payment or delivery.
                    </p>

                    <a
                      href="${escapeHtml(whatsappLink)}"
                      target="_blank"
                      style="display:inline-block; background:#16a34a; color:#ffffff; text-decoration:none; padding:13px 24px; border-radius:6px; font-size:14px; font-weight:600;"
                    >
                      Contact FEXA Support on WhatsApp
                    </a>

                  </td>
                </tr>

              </table>

            </td>
          </tr>

          <!-- WEBSITE -->
          <tr>
            <td style="padding:15px 25px 25px; text-align:center;">

              <p style="margin:0 0 12px; color:#6b7280; font-size:13px;">
                Thank you for choosing FEXA. We appreciate your trust in us!
              </p>

              <a
                href="${safeUrl(websiteUrl)}"
                target="_blank"
                style="color:#059669; font-size:14px; font-weight:600; text-decoration:none;"
              >
                Visit FEXA
              </a>

            </td>
          </tr>

          <!-- FOOTER -->
          <tr>
            <td style="background:#064e3b; padding:25px; text-align:center;">

              <p style="margin:0 0 8px; color:#ffffff; font-size:14px; font-weight:600;">
                FEXA
              </p>

              <p style="margin:0 0 10px; color:#d1fae5; font-size:12px;">
                Your Marketplace. Your Convenience.
              </p>

              <p style="margin:0; color:#a7f3d0; font-size:11px;">
                &copy; ${escapeHtml(currentYear)} FEXA. All rights reserved.
              </p>

              <p style="margin:12px 0 0; color:#a7f3d0; font-size:11px;">
                This is an automated order confirmation email. Please do not reply directly to this email.
              </p>

            </td>
          </tr>

        </table>

      </td>
    </tr>
  </table>

</body>
</html>
`;
}
