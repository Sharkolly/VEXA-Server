import { Request, Response, NextFunction } from "express";
import Vendor from "../../models/Vendor";
import sendEmail from "../../helpers/resend.helpers";
import { vendorVerifiedEmailTemplate } from "../../templates/VerifiedVendorEmail";

export const verifyVendor = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const { id} = req.params;

  try {
    const activateVendor = await Vendor.findById(id);
    if (!activateVendor) {
      return res
        .status(404)
        .json({ message: "No vendor found", success: false });
    }
    activateVendor.disabled = false;
    activateVendor.verified = true;

    await activateVendor.save();

    const vendorVerifiedEmail = vendorVerifiedEmailTemplate({
      firstName: activateVendor.firstName,
      businessName: activateVendor.businessName,
    });
    await sendEmail({
      to: activateVendor.email,
      subject: "Your FEXA Vendor Account is Verified — Start Selling Now!",
      getHTML: vendorVerifiedEmail,
    });

    return res
      .status(200)
      .json({ message: "Vendor is verified!", success: true });
  } catch (error) {
    next(error);
  }
};
