import { Request, Response, NextFunction } from "express";
import { get_vendor_details } from "../services/auth.services";

const vendor = async (req: Request, res: Response, next: NextFunction) => {
  const { vendor } = req;

  try {
    const VENDORDETAILS = await get_vendor_details(vendor?._id);
    if (!VENDORDETAILS)
      return res.status(404).json({ status: false, message: "No Vendor found" });

    return res.status(200).json({ status: true, message: VENDORDETAILS });
  } catch (error) {
    next(error);
  }
};

export default vendor;
