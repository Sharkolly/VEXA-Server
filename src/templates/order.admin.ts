export interface AdminOrderEmailParams {
  customerName: string;
  customerEmail: string;
  customerPhone: string;

  orderNumber: string;
  orderDate: string;
  orderTime: string;

  products: {
    productName: string;
    quantity: number;
    price: number;
  }[];

  subtotal: number;
  deliveryFee: number;
  total: number;

  deliveryAddress: string;
  deliveryCity: string;
  deliveryState: string;
  deliveryInstructions?: string;

  paymentStatus: string;
  paymentReference: string;

  adminDashboardUrl: string;
  websiteUrl: string;
}

export function adminNewOrderEmail({
  customerName,
  customerEmail,
  customerPhone,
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
  adminDashboardUrl,
  websiteUrl,
}: AdminOrderEmailParams): string {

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

  const formatNaira = (amount: number) =>
    new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 2,
    }).format(amount);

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

  const productRows = products.map((item) => `
    <tr>
      <td style="padding:13px 10px;border-bottom:1px solid #e5e7eb;color:#374151;font-size:14px;">
        ${escapeHtml(item.productName)}
      </td>
      <td align="center" style="padding:13px 10px;border-bottom:1px solid #e5e7eb;color:#374151;font-size:14px;">
        ${escapeHtml(item.quantity)}
      </td>
      <td align="right" style="padding:13px 10px;border-bottom:1px solid #e5e7eb;color:#374151;font-size:14px;">
        ${escapeHtml(formatNaira(item.price))}
      </td>
      <td align="right" style="padding:13px 10px;border-bottom:1px solid #e5e7eb;color:#111827;font-size:14px;font-weight:600;">
        ${escapeHtml(formatNaira(item.price * item.quantity))}
      </td>
    </tr>
  `).join("");

  const paymentColor =
    paymentStatus.toLowerCase() === "paid" ? "#059669" : "#d97706";

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>New Order - FEXA</title>
</head>

<body style="margin:0;padding:0;background:#f3f4f6;font-family:Arial,Helvetica,sans-serif;color:#111827;">

<table width="100%" cellpadding="0" cellspacing="0" border="0" style="padding:30px 12px;background:#f3f4f6;">
<tr>
<td align="center">

<table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:650px;background:#ffffff;border-radius:10px;overflow:hidden;">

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
      <p style="margin:8px 0 0;color:#d1fae5;font-size:13px;">
        Admin Order Notification
      </p>
    </td>
  </tr>

  <tr>
    <td style="padding:28px 25px 15px;">
      <h2 style="margin:0 0 12px;color:#064e3b;font-size:22px;">
        New Order Received!
      </h2>

      <p style="margin:0;color:#4b5563;font-size:14px;line-height:1.8;">
        A customer has successfully placed an order on FEXA.
        Here are the order details for your records.
      </p>
    </td>
  </tr>

  <tr>
    <td style="padding:15px 25px;">

      <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#ecfdf5;border:1px solid #a7f3d0;border-radius:8px;">
        <tr>
          <td style="padding:18px;">
            <p style="margin:0 0 8px;color:#065f46;font-size:11px;font-weight:bold;">
              ORDER REFERENCE
            </p>

            <h3 style="margin:0 0 12px;color:#064e3b;font-size:19px;">
              ${escapeHtml(orderNumber)}
            </h3>

            <p style="margin:0 0 6px;color:#374151;font-size:13px;">
              <strong>Date:</strong> ${escapeHtml(orderDate)}
            </p>

            <p style="margin:0;color:#374151;font-size:13px;">
              <strong>Time:</strong> ${escapeHtml(orderTime)}
            </p>
          </td>
        </tr>
      </table>

    </td>
  </tr>

  <tr>
    <td style="padding:15px 25px;">

      <h3 style="margin:0 0 14px;color:#111827;font-size:17px;">
        Customer Information
      </h3>

      <p style="margin:0 0 9px;color:#374151;font-size:14px;">
        <strong>Name:</strong> ${escapeHtml(customerName)}
      </p>

      <p style="margin:0 0 9px;color:#374151;font-size:14px;">
        <strong>Email:</strong> ${escapeHtml(customerEmail)}
      </p>

      <p style="margin:0;color:#374151;font-size:14px;">
        <strong>Phone:</strong> ${escapeHtml(customerPhone)}
      </p>

    </td>
  </tr>

  <tr>
    <td style="padding:15px 25px;">

      <h3 style="margin:0 0 14px;color:#111827;font-size:17px;">
        Items Ordered
      </h3>

      <table width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">

        <thead>
          <tr style="background:#f9fafb;">
            <th align="left" style="padding:11px 10px;color:#6b7280;font-size:11px;">PRODUCT</th>
            <th align="center" style="padding:11px 5px;color:#6b7280;font-size:11px;">QTY</th>
            <th align="right" style="padding:11px 5px;color:#6b7280;font-size:11px;">PRICE</th>
            <th align="right" style="padding:11px 5px;color:#6b7280;font-size:11px;">TOTAL</th>
          </tr>
        </thead>

        <tbody>
          ${productRows}
        </tbody>

      </table>

    </td>
  </tr>

  <tr>
    <td style="padding:15px 25px;">

      <h3 style="margin:0 0 12px;color:#111827;font-size:17px;">
        Payment Summary
      </h3>

      <table width="100%" cellpadding="0" cellspacing="0" border="0">

        <tr>
          <td style="padding:9px 0;color:#6b7280;font-size:14px;">
            Subtotal
          </td>
          <td align="right" style="padding:9px 0;color:#374151;font-size:14px;">
            ${escapeHtml(formatNaira(subtotal))}
          </td>
        </tr>

        <tr>
          <td style="padding:9px 0;color:#6b7280;font-size:14px;">
            Delivery Fee
          </td>
          <td align="right" style="padding:9px 0;color:#374151;font-size:14px;">
            ${escapeHtml(formatNaira(deliveryFee))}
          </td>
        </tr>

        <tr>
          <td style="padding:12px 0;border-top:1px solid #e5e7eb;color:#111827;font-size:16px;font-weight:bold;">
            Total Amount
          </td>
          <td align="right" style="padding:12px 0;border-top:1px solid #e5e7eb;color:#059669;font-size:18px;font-weight:bold;">
            ${escapeHtml(formatNaira(total))}
          </td>
        </tr>

      </table>

      <p style="margin:12px 0 0;color:#374151;font-size:13px;">
        <strong>Payment Status:</strong>
        <span style="color:${paymentColor};font-weight:bold;">
          ${escapeHtml(paymentStatus.toUpperCase())}
        </span>
      </p>

      <p style="margin:8px 0 0;color:#374151;font-size:13px;word-break:break-all;">
        <strong>Payment Reference:</strong> ${escapeHtml(paymentReference)}
      </p>

    </td>
  </tr>

  <tr>
    <td style="padding:15px 25px;">

      <h3 style="margin:0 0 14px;color:#111827;font-size:17px;">
        Delivery Information
      </h3>

      <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f9fafb;border-radius:8px;">
        <tr>
          <td style="padding:16px;">

            <p style="margin:0 0 10px;color:#374151;font-size:14px;line-height:1.7;">
              <strong>Address:</strong><br>
              ${escapeHtml(deliveryAddress)}
            </p>

            <p style="margin:0 0 8px;color:#374151;font-size:14px;">
              <strong>City:</strong> ${escapeHtml(deliveryCity)}
            </p>

            <p style="margin:0;color:#374151;font-size:14px;">
              <strong>State:</strong> ${escapeHtml(deliveryState)}
            </p>

            ${
              deliveryInstructions
                ? `<p style="margin:12px 0 0;color:#374151;font-size:14px;line-height:1.7;">
                    <strong>Delivery Instructions:</strong><br>
                    ${escapeHtml(deliveryInstructions)}
                  </p>`
                : ""
            }

          </td>
        </tr>
      </table>

    </td>
  </tr>

  <tr>
    <td style="padding:20px 25px;text-align:center;">

      <a
        href="${safeUrl(adminDashboardUrl)}"
        target="_blank"
        style="display:inline-block;background:#059669;color:#ffffff;text-decoration:none;padding:14px 28px;border-radius:6px;font-size:14px;font-weight:bold;"
      >
        View Order in Admin Dashboard
      </a>

    </td>
  </tr>

  <tr>
    <td style="background:#064e3b;padding:25px;text-align:center;">

      <p style="margin:0 0 8px;color:#ffffff;font-size:16px;font-weight:bold;">
        FEXA
      </p>

      <p style="margin:0 0 12px;color:#d1fae5;font-size:12px;">
        Your Marketplace. Your Convenience.
      </p>

      <a href="${safeUrl(websiteUrl)}" style="color:#a7f3d0;font-size:12px;text-decoration:none;">
        Visit FEXA
      </a>

      <p style="margin:15px 0 0;color:#a7f3d0;font-size:11px;">
        &copy; ${new Date().getFullYear()} FEXA. All rights reserved.
      </p>

      <p style="margin:10px 0 0;color:#a7f3d0;font-size:11px;">
        Automated admin notification.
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
