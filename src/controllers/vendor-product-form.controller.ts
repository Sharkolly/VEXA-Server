import { NextFunction, Request, Response } from "express";
import { createProduct } from "../services/vendor.service";
import slugify from "slugify";
import Vendor from "../models/Vendor";
import { getRedis } from "../lib/redis";
import clearCache from "../utils/clearCache";

export const ProductForm = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const vendor = req.vendor as { _id: string } | undefined;

  const vendorId = vendor?._id;

  if (!vendorId) {
    return res.status(403).json({
      message: "Please Login to publish your product",
      success: false,
    });
  }

  try {
    const {
      name,
      price,
      category,
      subCategory,
      tags,
      description,
      images,
      video,
      brand,
      discount,
      color,
      deviceSpecifications,
      condition,
      size,
      stock,
    } = req.body;

    if (
      !name ||
      !price ||
      !category ||
      !subCategory ||
      !description ||
      !images ||
      !condition ||
      !color ||
      !stock
    ) {
      return res.status(403).json({
        message:
          "Please fill in all required fields, including name, price, category, sub-category, description, color, images, stock in red asterisk.",
        success: false,
      });
    }

    const deviceSpec = JSON.parse(req.body.deviceSpecifications || "{}");
    const slug = slugify(req.body.name, {
      lower: true,
      strict: true,
    });

    const product = {
      name,
      price,
      category: category.toLowerCase(),
      subCategory,
      tags,
      description,
      images,
      video,
      brand,
      discount,
      color,
      condition,
      size,
      deviceSpecifications: deviceSpec,
      slug,
      vendor,
    };

    // const checkIfSlugExists = await Product.findOne({ slug });

    // if (checkIfSlugExists) {
    //   res.status(403).json({
    //     status: false,
    //     message: "Product with this name already exists. Please use another name",
    //   });
    // }

    const VENDORDETAILS = await Vendor.findById(vendorId);

    if (!VENDORDETAILS) {
      return res
        .status(404)
        .json({
          message: "No account found, please login to upload your product",
          success: false,
        });
    }

    const vendorIsDisabled = VENDORDETAILS.disabled;
    const vendorIsVerified = VENDORDETAILS.verified;

    if (vendorIsDisabled) {
      return res.status(400).json({
        message:
          "Your account has been disabled, please contact the admin for support",
        success: false,
      });
    }
    if (!vendorIsVerified) {
      return res.status(400).json({
        message:
          "Your account has not been verified, please contact the admin for support",
        success: false,
      });
    }

    await createProduct(product);

    await clearCache(["fexa:product*", "fexa:vendor*"]);

    return res.status(201).json({
      success: true,
      message: "Product created successfully!",
    });
  } catch (error: any) {
    next(error);
  }
};
