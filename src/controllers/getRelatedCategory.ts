import { Request, Response, NextFunction } from "express";
import { relatedCategory } from "../services/product.services";

export const RelatedCategory = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const { category } = req.params;

  try {
    const searchedProducts = await relatedCategory(category as string);
    if(!searchedProducts) {
      return res.status(404).json({message: 'Related Category is empty', success: false, data: []})
    }
    return res.status(200).json({ success: true, data: searchedProducts })
  } catch (err) {
    next(err);
  }
};
