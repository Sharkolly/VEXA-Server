import { Request, Response, NextFunction } from "express";
import bcrypt from "bcrypt";
import slugify from "slugify";
import { VENDORSIGNUPTODB } from "../services/auth.services";
import Vendor from "../models/Vendor";
import axios from "axios";
import sendEmail from "../helpers/resend.helpers";
import { welcomeEmailForVendorsTemplate } from "../templates/welcomeEmailVendors";
import { adminNewVendorSignupEmail } from "../templates/AlertEmailAdminVendor";

export const VendorSignup = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const {
    firstName,
    lastName,
    businessName,
    email,
    password,
    selectedCategoryAndSubCategory,
    bankName,
    accountNumber,
    accountName,
    phoneNumber,
    businessDescription,
    businessAddress,
    businessCacNumber,
    registeredBusinessName,
  } = req.body;

  if (!password || !email) {
    return res
      .status(403)
      .json({ message: "Complete the form", status: false });
  }
  if (
    !firstName ||
    !lastName ||
    !password ||
    !email ||
    !businessName ||
    !selectedCategoryAndSubCategory ||
    !bankName ||
    !accountNumber ||
    !accountName ||
    !phoneNumber ||
    !businessDescription ||
    !businessAddress ||
    !businessCacNumber ||
    !registeredBusinessName
  ) {
    return res
      .status(403)
      .json({ message: "Complete the form", success: false });
  }

  const regexForValidPassword =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/;

  const regexForValidEmail = /^[a-zA-Z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

  if (!regexForValidEmail.test(email)) {
    return res.status(403).json({
      message: "Email is not a valid email",
      success: false,
      type: "EMAIL",
    });
  }

  if (!regexForValidPassword.test(password)) {
    return res.status(403).json({
      message:
        "Password must have minimum of 8 characters, 1 Uppercase Letter, 1 Lowercase Letter, 1 Number and 1 Special Character",
      type: "PASSWORD",
      success: false,
    });
  }
  const normalizePhone = (phone: number) => {
    let phoneNumber = String(phone).trim();

    if (phoneNumber.startsWith("0")) {
      const newNumber = "+234" + phoneNumber.slice(1);
      return Number(newNumber);
    }

    if (phoneNumber.startsWith("234")) {
      const newNumber = "+" + phoneNumber;
      return Number(newNumber);
    }

    if (phoneNumber.startsWith("+234")) {
      return Number(phoneNumber);
    }

    const newNumber = "+234" + phoneNumber;
    return Number(newNumber);
  };

  try {
    const VendorExists = await Vendor.findOne({ email });
    if (VendorExists)
      return res.status(401).json({ message: "Email Exists", success: false });

    const formattedPhone = Number(normalizePhone(phoneNumber));

    const VendorNumberExists = await Vendor.findOne({
      phoneNumber: formattedPhone,
    });
    const VendorAccountNumberExists = await Vendor.findOne({
      accountNumber,
      bankCode: bankName.code,
      bankName: bankName.name,
    });

    const newBusinessName = slugify(req.body.businessName, {
      lower: true,
      strict: true,
    });

    if (VendorNumberExists)
      return res
        .status(401)
        .json({ message: "Phone Number Exists", success: false });

    if (VendorAccountNumberExists)
      return res
        .status(401)
        .json({ message: "Account Number Exists", success: false });

    const { data } = await axios.post(
      "https://api.paystack.co/subaccount",
      {
        business_name: newBusinessName,
        settlement_bank: bankName.code,
        account_number: accountNumber,
        percentage_charge: 10,
        primary_contact_email: email,
        primary_contact_name: accountName,
        primary_contact_phone: phoneNumber,
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
          "Content-Type": "application/json",
        },
      },
    );

    const { subaccount_code } = data.data;

    const hashedPassword = await bcrypt.hash(password, 10);

    const { vendorIdToString } = await VENDORSIGNUPTODB({
      hashedPassword,
      email,
      firstName,
      lastName,
      phoneNumber,
      newBusinessName,
      selectedCategoryAndSubCategory,
      bankName,
      accountNumber,
      accountName,
      businessDescription,
      subaccount_code,
      businessAddress,
      businessCacNumber,
      registeredBusinessName,
    });
    const createdDate = String(new Date().toLocaleDateString());
    const createdTime = String(new Date().toLocaleTimeString());

    const getHTML = welcomeEmailForVendorsTemplate({
      firstName,
      websiteUrl: "https://vexa-admin.vercel.app/",
    });

    const ownerName = `${lastName} ${firstName}`;

    const getAdminVendorSignupHTML = adminNewVendorSignupEmail({
      vendorId: vendorIdToString,
      businessName,
      ownerName,
      email,
      phoneNumber,

      category: selectedCategoryAndSubCategory[0].category,
      businessDescription,
      signupDate: createdDate,
      signupTime: createdTime,
      adminDashboardUrl: "https://vexa-admin.vercel.app/",
      websiteUrl: "https://vexa-admin.vercel.app/",
    });

    await Promise.allSettled([
      sendEmail({
        to: email,
        subject: "Welcome to FEXA — Let’s Grow Your Business Together",
        getHTML,
      }),
      sendEmail({
        to: "fexastore@gmail.com",
        subject:
          "FEXA Admin Alert: New Vendor Registration – Verification Required",
        getHTML: getAdminVendorSignupHTML,
      }),
    ]);

    return res.status(200).json({
      success: true,
      message: "Vendor Account Created Successfully",
    });
  } catch (err: unknown) {
    next(err);
  }
};
