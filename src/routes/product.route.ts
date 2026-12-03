import { Router, RequestHandler } from "express";
import { token_verify } from "../middlewares/token_verify.middleware";
import { getAllProducts } from "../controllers/allproduct.controller";
import { getAllPro } from "../controllers/allProducts.controller";
import { getHomeProduct } from "../controllers/HomeProduct.controller";
import { getProduct } from "../controllers/product_id.controller";
import { Category } from "../controllers/getCategory";
import { RelatedCategory } from "../controllers/getRelatedCategory";
import initializePayment from "../controllers/initializePayment.controller";
import getDeliveryLocationDistance from "../controllers/locationDistance.controller";
import express from "express";
import { AllCategory } from "../controllers/allCategory.controler";
import { getSuccessfulOrderHistory } from "../controllers/userSuccessfulOrderHistory.controller";
import { getSuccessfulOrderById } from "../controllers/userOrderByID.controller";

const router = Router(); 

router.get("/", getAllProducts);

router.get("/min", getHomeProduct);

router.get("/all", getAllPro);

router.get("/category", Category);

router.get("/category/:category", RelatedCategory);

router.get("/:category/:subCategory/:slug/:id", getProduct);

router.get("/all-category", AllCategory);

router.get(
  "/order/successful",
  token_verify, 
  getSuccessfulOrderHistory as unknown as RequestHandler,
);

router.get(
  "/order/successful/:orderId",
  token_verify,
  getSuccessfulOrderById as unknown as RequestHandler,
);

router.post("/get-distance", token_verify, getDeliveryLocationDistance);

router.post("/initialize-payment", token_verify, initializePayment);

export default router;
