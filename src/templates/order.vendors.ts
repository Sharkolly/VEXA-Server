export interface VendorOrderProduct {
  productName: string;
  quantity: number;
  price: number;
}

export interface VendorOrderEmailParams {
  vendorName: string;

  orderNumber: string;
  orderDate: string;
  orderTime: string;

  products: VendorOrderProduct[];

  vendorProductSubtotal: number;
  vendorCommission: number;
  vendorPayout: number;

  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddress: string;
  deliveryState: string;
  deliveryCity: string;
  deliveryInstructions?: string;

  paymentStatus: string;
  paymentReference: string;
  deliveryFee: number;

  vendorDashboardUrl: string;
  currentYear?: number;
}

export function orderForVendors({
  vendorName,
  orderNumber,
  orderDate,
  orderTime,
  products,
  vendorProductSubtotal,
  vendorCommission,
  vendorPayout,
  customerName,
  customerEmail,
  customerPhone,
  deliveryState,
  deliveryCity,
  deliveryAddress,
  deliveryInstructions,
  paymentStatus,
  paymentReference,
  deliveryFee,
  vendorDashboardUrl,
  currentYear = new Date().getFullYear(),
}: VendorOrderEmailParams): string {
  // Escape dynamic values before inserting them into HTML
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

  // Format Nigerian currency
  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 2,
    }).format(amount);

  // Validate dashboard URL
  const getSafeUrl = (url: string) => {
    try {
      const parsedUrl = new URL(url);

      if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
        return "#";
      }

      return escapeHtml(parsedUrl.toString());
    } catch {
      return "#";
    }
  };

  const safeVendorName = escapeHtml(vendorName || "there");
  const safeOrderNumber = escapeHtml(orderNumber);
  const safeOrderDate = escapeHtml(orderDate);
  const safeOrderTime = escapeHtml(orderTime);

  const safeCustomerName = escapeHtml(customerName);
  const safeCustomerEmail = escapeHtml(customerEmail);
  const safeDeliveryState = escapeHtml(deliveryState);
  const safeDeliveryCity = escapeHtml(deliveryCity);
  const safeCustomerPhone = escapeHtml(customerPhone);
  const safeDeliveryAddress = escapeHtml(deliveryAddress);

  const safeDeliveryInstructions = escapeHtml(
    deliveryInstructions || "No additional delivery instructions.",
  );

  const safePaymentStatus = escapeHtml(paymentStatus);
  const safePaymentReference = escapeHtml(paymentReference);

  const safeDashboardUrl = getSafeUrl(vendorDashboardUrl);

  // Generate product rows dynamically
  const productRows = products
    .map((product) => {
      const safeProductName = escapeHtml(product.productName);
      const safeQuantity = escapeHtml(product.quantity);
      const productTotal = formatCurrency(product.price * product.quantity);

      return `
        <tr>
          <td style="padding:12px 0; font-size:13px; color:#374151; border-bottom:1px solid #e5e7eb;">
            ${safeProductName}
          </td>

          <td align="center" style="padding:12px 5px; font-size:13px; color:#374151; border-bottom:1px solid #e5e7eb;">
            ${safeQuantity}
          </td>

          <td align="right" style="padding:12px 0; font-size:13px; font-weight:bold; color:#111827; border-bottom:1px solid #e5e7eb;">
            ${productTotal}
          </td>
        </tr>
      `;
    })
    .join("");

  const safeVendorSubtotal = formatCurrency(vendorProductSubtotal);

  const safeVendorCommission = formatCurrency(vendorCommission);

  const safeVendorPayout = formatCurrency(vendorPayout);

  const safeDeliveryFee = formatCurrency(deliveryFee);

  const safeCurrentYear = escapeHtml(currentYear);

  return `
<!DOCTYPE html>
<html lang="en">

<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>New Order - FEXA</title>
</head>

<body style="margin:0; padding:0; background-color:#f3f4f6; font-family:Arial, Helvetica, sans-serif; color:#1f2937;">

  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f3f4f6; padding:30px 10px;">
    <tr>
      <td align="center">

        <table width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px; width:100%; background-color:#ffffff; border-radius:16px; overflow:hidden;">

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
                Your marketplace. Your business.
              </p>
              </td>
            </tr>


          <!-- Order notification -->
          <tr>
            <td style="padding:35px 30px 20px; text-align:center;">

              <div style="display:inline-block; background-color:#d1fae5; color:#047857; padding:8px 16px; border-radius:30px; font-size:11px; font-weight:bold; letter-spacing:1px;">
                NEW ORDER RECEIVED
              </div>

              <h2 style="margin:20px 0 10px; font-size:26px; color:#111827;">
                Congratulations, ${safeVendorName}!
              </h2>

              <p style="margin:0; font-size:15px; line-height:25px; color:#6b7280;">
                A customer has placed an order for your product(s) on FEXA.
                Please review the order details below and prepare for fulfilment.
              </p>

            </td>
          </tr>

          <!-- Order number -->
          <tr>
            <td style="padding:10px 30px 25px;">

              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#ecfdf5; border:1px solid #a7f3d0; border-radius:12px;">
                <tr>
                  <td style="padding:18px 20px;">

                    <p style="margin:0 0 6px; font-size:12px; color:#047857;">
                      ORDER NUMBER
                    </p>

                    <p style="margin:0; font-size:20px; font-weight:bold; color:#065f46;">
                      #${safeOrderNumber}
                    </p>

                    <p style="margin:10px 0 0; font-size:12px; color:#6b7280;">
                      Ordered on ${safeOrderDate} at ${safeOrderTime}
                    </p>

                  </td>
                </tr>
              </table>

            </td>
          </tr>

          <!-- Products -->
          <tr>
            <td style="padding:0 30px 25px;">

              <h3 style="margin:0 0 15px; font-size:18px; color:#111827;">
                Ordered Products
              </h3>

              <table width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <th align="left" style="padding:10px 0; font-size:12px; color:#6b7280; border-bottom:1px solid #e5e7eb;">
                    Product
                  </th>

                  <th align="center" style="padding:10px 5px; font-size:12px; color:#6b7280; border-bottom:1px solid #e5e7eb;">
                    Qty
                  </th>

                  <th align="right" style="padding:10px 0; font-size:12px; color:#6b7280; border-bottom:1px solid #e5e7eb;">
                    Total
                  </th>
                </tr>

                ${productRows}
              </table>

              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:15px;">
                <tr>
                  <td style="padding:15px 0 5px; font-size:13px; color:#6b7280;">
                    Product subtotal
                  </td>

                  <td align="right" style="padding:15px 0 5px; font-size:14px; font-weight:bold; color:#111827;">
                    ${safeVendorSubtotal}
                  </td>
                </tr>
              </table>

            </td>
          </tr>

          <!-- Vendor earnings -->
          <tr>
            <td style="padding:0 30px 25px;">

              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f0fdf4; border:1px solid #bbf7d0; border-radius:12px;">
                <tr>
                  <td style="padding:20px;">

                    <h3 style="margin:0 0 15px; font-size:17px; color:#166534;">
                      Your Earnings
                    </h3>

                    <table width="100%" cellpadding="0" cellspacing="0" border="0">

                      <tr>
                        <td style="padding:7px 0; font-size:13px; color:#4b5563;">
                          Customer paid for your products
                        </td>

                        <td align="right" style="padding:7px 0; font-size:13px; color:#111827; font-weight:bold;">
                          ${safeVendorSubtotal}
                        </td>
                      </tr>

                      <tr>
                        <td style="padding:7px 0; font-size:13px; color:#4b5563;">
                          FEXA commission / deductions
                        </td>

                        <td align="right" style="padding:7px 0; font-size:13px; color:#dc2626;">
                          -${safeVendorCommission}
                        </td>
                      </tr>

                      <tr>
                        <td colspan="2" style="padding:10px 0;">
                          <div style="border-top:1px dashed #86efac;"></div>
                        </td>
                      </tr>

                      <tr>
                        <td style="font-size:14px; font-weight:bold; color:#166534;">
                          Your payout
                        </td>

                        <td align="right" style="font-size:23px; font-weight:800; color:#059669;">
                          ${safeVendorPayout}
                        </td>
                      </tr>

                    </table>

                    <p style="margin:15px 0 0; font-size:11px; line-height:18px; color:#6b7280;">
                      Your payout is the amount payable to you after applicable FEXA commissions and deductions.
                      Delivery fees and other charges are excluded unless stated otherwise.
                    </p>

                  </td>
                </tr>
              </table>

            </td>
          </tr>

          <!-- Customer information -->
          <tr>
            <td style="padding:0 30px 25px;">

              <h3 style="margin:0 0 15px; font-size:18px; color:#111827;">
                Customer & Delivery Details
              </h3>

              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid #e5e7eb; border-radius:12px;">
                <tr>
                  <td style="padding:18px 20px;">

<div style="padding:20px; background:#f9fafb; border:1px solid #e5e7eb; border-radius:8px;">

  <!-- CUSTOMER NAME -->
  <p style="margin:0 0 6px; font-size:12px; color:#9ca3af; font-weight:600;">
    CUSTOMER NAME
  </p>
  <p style="margin:0 0 18px; font-size:14px; font-weight:600; color:#111827;">
    ${safeCustomerName}
  </p>

  <!-- PHONE NUMBER -->
  <p style="margin:0 0 6px; font-size:12px; color:#9ca3af; font-weight:600;">
    PHONE NUMBER
  </p>
  <a
    href="tel:${safeCustomerPhone}"
    style="display:block; margin:0 0 10px; font-size:14px; color:#111827; text-decoration:none;"
  >
    ${safeCustomerPhone}
  </a>

  <!-- WHATSAPP -->
  <p style="margin:0 0 6px; font-size:12px; color:#9ca3af; font-weight:600;">
    CONTACT ON WHATSAPP
  </p>
  <a
    href="https://wa.me/${safeCustomerPhone}?text=${encodeURIComponent(
      "Hello, I am contacting you about your order on FEXA."
    )}"
    target="_blank"
    style="display:inline-block; margin:0 0 18px; font-size:14px; color:#059669; font-weight:600; text-decoration:none;"
  >
    TEXT NOW →
  </a>

  <!-- EMAIL -->
  <p style="margin:0 0 6px; font-size:12px; color:#9ca3af; font-weight:600;">
    EMAIL ADDRESS
  </p>
  <p style="margin:0 0 18px; font-size:14px; color:#111827; word-break:break-word;">
    ${safeCustomerEmail}
  </p>

  <!-- DELIVERY STATE -->
  <p style="margin:0 0 6px; font-size:12px; color:#9ca3af; font-weight:600;">
    DELIVERY STATE
  </p>
  <p style="margin:0 0 18px; font-size:14px; color:#111827;">
    ${safeDeliveryState}
  </p>

  <!-- DELIVERY CITY -->
  <p style="margin:0 0 6px; font-size:12px; color:#9ca3af; font-weight:600;">
    DELIVERY CITY
  </p>
  <p style="margin:0 0 18px; font-size:14px; color:#111827;">
    ${safeDeliveryCity}
  </p>

  <!-- DELIVERY ADDRESS -->
  <p style="margin:0 0 6px; font-size:12px; color:#9ca3af; font-weight:600;">
    DELIVERY ADDRESS
  </p>
  <p style="margin:0; font-size:14px; line-height:22px; color:#111827;">
    ${safeDeliveryAddress}
  </p>

  <!-- DELIVERY INSTRUCTIONS -->
  ${
    safeDeliveryInstructions
      ? `
        <div style="margin-top:16px; padding:12px; background:#ffffff; border-left:3px solid #059669; border-radius:4px;">
          <p style="margin:0 0 5px; font-size:12px; color:#6b7280; font-weight:600;">
            DELIVERY INSTRUCTIONS
          </p>
          <p style="margin:0; font-size:13px; line-height:21px; color:#374151;">
            ${safeDeliveryInstructions}
          </p>
        </div>
      `
      : ""
  }

</div>


                  </td>
                </tr>
              </table>

            </td>
          </tr>

          <!-- Payment details -->
          <tr>
            <td style="padding:0 30px 25px;">

              <h3 style="margin:0 0 15px; font-size:18px; color:#111827;">
                Payment Information
              </h3>

              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f9fafb; border-radius:12px;">
                <tr>
                  <td style="padding:18px 20px;">

                    <table width="100%" cellpadding="0" cellspacing="0" border="0">

                      <tr>
                        <td style="padding:7px 0; font-size:13px; color:#6b7280;">
                          Payment status
                        </td>

                        <td align="right" style="padding:7px 0; font-size:13px; color:#059669; font-weight:bold;">
                          ${safePaymentStatus}
                        </td>
                      </tr>

                      <tr>
                        <td style="padding:7px 0; font-size:13px; color:#6b7280;">
                          Payment reference
                        </td>

                        <td align="right" style="padding:7px 0; font-size:12px; color:#111827; font-weight:bold; word-break:break-all;">
                          ${safePaymentReference}
                        </td>
                      </tr>

                      <tr>
                        <td style="padding:7px 0; font-size:13px; color:#6b7280;">
                          Delivery fee
                        </td>

                        <td align="right" style="padding:7px 0; font-size:13px; color:#111827;">
                          ${safeDeliveryFee}
                        </td>
                      </tr>

                    </table>

                  </td>
                </tr>
              </table>

            </td>
          </tr>

          <!-- Vendor action -->
          <tr>
            <td style="padding:0 30px 35px;">

              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#ecfdf5; border-radius:12px;">
                <tr>
                  <td style="padding:20px; text-align:center;">

                    <h3 style="margin:0 0 10px; font-size:17px; color:#065f46;">
                      What happens next?
                    </h3>

                    <p style="margin:0; font-size:13px; line-height:23px; color:#4b5563;">
                      Please log in to your FEXA vendor dashboard to view the order,
                      confirm availability, and prepare the product for delivery.
                    </p>

                    <a href="${safeDashboardUrl}" style="display:inline-block; margin-top:20px; padding:14px 25px; background-color:#059669; color:#ffffff; text-decoration:none; font-size:14px; font-weight:bold; border-radius:8px;">
                      View Order
                    </a>

                  </td>
                </tr>
              </table>

            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#111827; padding:25px 30px; text-align:center;">

              <h2 style="margin:0; font-size:22px; font-weight:800; color:#ffffff;">
                FEXA<span style="color:#34d399;">.</span>
              </h2>

              <p style="margin:10px 0; font-size:12px; line-height:20px; color:#9ca3af;">
                Thank you for being part of the FEXA marketplace.
                We're excited to help your business grow.
              </p>

              <p style="margin:15px 0 0; font-size:11px; color:#6b7280;">
                Need help?
                <a href="mailto:support@fexa.com" style="color:#34d399; text-decoration:none;">
                  FEXA Support
                </a>
              </p>

              <p style="margin:15px 0 0; font-size:10px; color:#6b7280;">
                © ${safeCurrentYear} FEXA. All rights reserved.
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
