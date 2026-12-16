export interface AdminNewVendorSignupParams {
  vendorId?: string;
  businessName: string;
  ownerName: string;
  email: string;
  phoneNumber: string;
  category: string;
  businessDescription?: string;
  signupDate: string;
  signupTime?: string;
  adminDashboardUrl: string;
  websiteUrl: string;
}

export function adminNewVendorSignupEmail({
  vendorId = "",
  businessName,
  ownerName,
  email,
  phoneNumber,
  category,
  businessDescription,
  signupDate,
  signupTime,
  adminDashboardUrl,
  websiteUrl,
}: AdminNewVendorSignupParams): string {
  const escapeHtml = (value: string) =>
    value.replace(/[&<>"']/g, (char) => {
      const entities: Record<string, string> = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      };

      return entities[char];
    });

  const safeVendorId = escapeHtml(vendorId || "N/A");
  const safeBusinessName = escapeHtml(businessName || "New Vendor");
  const safeOwnerName = escapeHtml(ownerName || "N/A");
  const safeEmail = escapeHtml(email || "N/A");
  const safePhoneNumber = escapeHtml(phoneNumber || "N/A");
  const safeCategory = escapeHtml(category || "General");
  const safeDescription = escapeHtml(
    businessDescription?.trim() || "No business description provided yet.",
  );
  const safeSignupDate = escapeHtml(signupDate || "");
  const safeSignupTime = escapeHtml(signupTime || "");
  const safeAdminDashboardUrl = escapeHtml(adminDashboardUrl);
  const safeWebsiteUrl = escapeHtml(websiteUrl);

  return `
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="color-scheme" content="light" />
    <title>New Vendor Registration — FEXA Admin</title>
  </head>

  <body
    style="
      margin: 0;
      padding: 0;
      background-color: #f1f5f9;
      font-family: Arial, Helvetica, sans-serif;
      color: #0f172a;
    "
  >
    <table
      role="presentation"
      width="100%"
      cellspacing="0"
      cellpadding="0"
      border="0"
      style="background-color: #f1f5f9; padding: 30px 10px;"
    >
      <tr>
        <td align="center">
          <table
            role="presentation"
            width="600"
            cellspacing="0"
            cellpadding="0"
            border="0"
            style="
              width: 100%;
              max-width: 600px;
              background-color: #ffffff;
              border-radius: 12px;
              overflow: hidden;
            "
          >
            <!-- FEXA Logo -->
            <tr>
              <td align="center" style="padding: 28px 20px;">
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
              </td>
            </tr>

            <!-- Admin Alert Banner -->
            <tr>
              <td
                align="center"
                style="
                  background-color: #047857;
                  padding: 38px 25px;
                  color: #ffffff;
                "
              >
                <p
                  style="
                    margin: 0 0 12px;
                    color: #d1fae5;
                    font-size: 12px;
                    font-weight: bold;
                    letter-spacing: 2px;
                    text-transform: uppercase;
                  "
                >
                  FEXA Admin Alert • Vendor Onboarding
                </p>

                <h1
                  style="
                    margin: 0;
                    font-size: 28px;
                    line-height: 1.3;
                    font-weight: bold;
                    color: #ffffff;
                  "
                >
                  New Vendor Signed Up!
                </h1>

                <p
                  style="
                    margin: 14px 0 0;
                    color: #ecfdf5;
                    font-size: 15px;
                    line-height: 1.8;
                  "
                >
                  ${safeBusinessName} just registered on the FEXA Marketplace.
                </p>
              </td>
            </tr>

            <!-- Main Content -->
            <tr>
              <td
                style="
                  padding: 35px 30px;
                  font-size: 15px;
                  line-height: 1.9;
                  color: #475569;
                "
              >
                <p style="margin: 0 0 18px; color: #0f172a;">
                  Hello <strong>FEXA Admin</strong>,
                </p>

                <p style="margin: 0 0 22px;">
                  A new vendor account has been created on
                  <strong style="color: #047857;">FEXA</strong> and is ready for
                  review in the admin dashboard. Here are the registration details:
                </p>

                <!-- Vendor Details Box -->
                <table
                  role="presentation"
                  width="100%"
                  cellspacing="0"
                  cellpadding="0"
                  border="0"
                  style="
                    background-color: #f0fdf4;
                    border: 1px solid #d1fae5;
                    border-radius: 8px;
                    margin: 0 0 25px;
                  "
                >
                  <tr>
                    <td style="padding: 22px 20px;">
                      <h2
                        style="
                          margin: 0 0 16px;
                          color: #065f46;
                          font-size: 18px;
                          line-height: 1.5;
                        "
                      >
                        Vendor Registration Summary
                      </h2>

                      <table
                        role="presentation"
                        width="100%"
                        cellspacing="0"
                        cellpadding="0"
                        border="0"
                        style="font-size: 14px; line-height: 1.7; color: #334155;"
                      >
                        <tr>
                          <td style="padding: 6px 0; color: #64748b; width: 38%;">
                            Business Name:
                          </td>
                          <td style="padding: 6px 0; font-weight: bold; color: #0f172a;">
                            ${safeBusinessName}
                          </td>
                        </tr>
                        <tr>
                          <td style="padding: 6px 0; color: #64748b;">
                            Account Owner:
                          </td>
                          <td style="padding: 6px 0; font-weight: bold; color: #0f172a;">
                            ${safeOwnerName}
                          </td>
                        </tr>
                        <tr>
                          <td style="padding: 6px 0; color: #64748b;">
                            Email Address:
                          </td>
                          <td style="padding: 6px 0;">
                            <a
                              href="mailto:${safeEmail}"
                              style="color: #047857; text-decoration: none; font-weight: bold;"
                            >
                              ${safeEmail}
                            </a>
                          </td>
                        </tr>
                        <tr>
                          <td style="padding: 6px 0; color: #64748b;">
                            Phone Number:
                          </td>
                          <td style="padding: 6px 0; font-weight: bold; color: #0f172a;">
                            ${safePhoneNumber}
                          </td>
                        </tr>
                        <tr>
                          <td style="padding: 6px 0; color: #64748b;">
                            Whatsapp:
                          </td>
                        <td style="padding: 6px 0; font-weight: bold; color: #06602c;">
  <a href="https://wa.me{safePhoneNumber}?text=Hello%2C%20I%20would%20like%20to%20chat">
    Chat on WhatsApp
  </a>
</td>
                        </tr>
                        <tr>
                          <td style="padding: 6px 0; color: #64748b;">
                            Store Category:
                          </td>
                          <td style="padding: 6px 0; font-weight: bold; color: #047857; text-transform: capitalize;">
                            ${safeCategory}
                          </td>
                        </tr>
                        <tr>
                          <td style="padding: 6px 0; color: #64748b;">
                            Vendor ID:
                          </td>
                          <td style="padding: 6px 0; font-family: monospace; font-size: 13px; color: #0f172a;">
                            ${safeVendorId}
                          </td>
                        </tr>
                        <tr>
                          <td style="padding: 6px 0; color: #64748b;">
                            Registered On:
                          </td>
                          <td style="padding: 6px 0; color: #0f172a;">
                            ${safeSignupDate}${safeSignupTime ? ` at ${safeSignupTime}` : ""}
                          </td>
                        </tr>
                      </table>

                      <div
                        style="
                          margin-top: 14px;
                          padding-top: 14px;
                          border-top: 1px solid #d1fae5;
                          font-size: 13px;
                          color: #475569;
                        "
                      >
                        <strong style="color: #065f46;">Business Description:</strong><br />
                        ${safeDescription}
                      </div>
                    </td>
                  </tr>
                </table>

                <p style="margin: 0 0 24px;">
                  Review the vendor's store details, verify their business
                  information, and manage their approval status directly from the
                  FEXA Admin Portal.
                </p>

                <!-- Admin Dashboard Button -->
                <table
                  role="presentation"
                  cellspacing="0"
                  cellpadding="0"
                  border="0"
                  style="margin: 28px 0;"
                >
                  <tr>
                    <td
                      align="center"
                      bgcolor="#047857"
                      style="border-radius: 7px;"
                    >
                      <a
                        href="https://vexa-server.onrender.com/api/admin/${vendorId}/activate"
                      
                        target="_blank"
                        style="
                          display: inline-block;
                          padding: 15px 28px;
                          color: #ffffff;
                          text-decoration: none;
                          font-size: 15px;
                          font-weight: bold;
                          border-radius: 7px;
                        "
                      >
                   
                        Verify Vendor
                      </a>
                    </td>
                  </tr>
                </table>

                <p
                  style="
                    margin: 24px 0 0;
                    color: #334155;
                    line-height: 1.8;
                  "
                >
                  Automated Notification,<br />
                  <strong style="color: #047857; font-size: 16px;">
                    FEXA System
                  </strong>
                  <br />
                  <span style="color: #64748b; font-size: 13px;">
                    Marketplace Operations
                  </span>
                </p>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td
                align="center"
                style="
                  background-color: #f8fafc;
                  border-top: 1px solid #e2e8f0;
                  padding: 24px 20px;
                  color: #64748b;
                  font-size: 12px;
                  line-height: 1.8;
                "
              >
                <p style="margin: 0 0 8px;">
                  <a
                    href="${safeWebsiteUrl}"
                    target="_blank"
                    style="color: #047857; text-decoration: none;"
                  >
                    Visit FEXA
                  </a>
                  &nbsp; | &nbsp;
                  <a
                    href="${safeAdminDashboardUrl}"
                    target="_blank"
                    style="color: #047857; text-decoration: none;"
                  >
                    Admin Portal
                  </a>
                </p>

                <p style="margin: 0 0 8px;">
                  Great products. Great choices. A better shopping experience.
                </p>

                <p style="margin: 0;">
                  &copy; ${new Date().getFullYear()} FEXA. All rights reserved.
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
