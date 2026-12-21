import { Router, RequestHandler } from "express";
import { token_verify } from "../middlewares/token_verify.middleware";
import { getAllProducts } from "../controllers/allproduct.controller";
import { getShopProducts } from "../controllers/allProducts.controller";
import { getHomeProduct } from "../controllers/HomeProduct.controller";
import { getSingleProduct } from "../controllers/product_id.controller";
import { Category } from "../controllers/getCategory";
import { RelatedCategory } from "../controllers/getRelatedCategory";
import initializePayment from "../controllers/initializePayment.controller";
import getDeliveryLocationDistance from "../controllers/locationDistance.controller";
import { AllCategory } from "../controllers/allCategory.controler";
import { getSuccessfulOrderHistory } from "../controllers/userSuccessfulOrderHistory.controller";
import { getSuccessfulOrderById } from "../controllers/userOrderByID.controller";
import {
  PaymentProductlimiter,
  SearchProductlimiter,
} from "../helpers/express-rate-limit";

const router = Router();

//search product in search page
router.get("/", SearchProductlimiter, getAllProducts);

//home products
router.get("/home-product", getHomeProduct);

//shop products
router.get("/shop", getShopProducts);

// search category in search page
router.get("/category", Category);

//related category
router.get("/related-category/:category", RelatedCategory);

// single product
router.get("/:category/:subCategory/:slug/:id", getSingleProduct);

// all category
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

router.post(
  "/initialize-payment",
  PaymentProductlimiter,
  token_verify,
  initializePayment,
);

export default router;
