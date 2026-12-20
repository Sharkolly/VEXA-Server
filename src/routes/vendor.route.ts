import { Request, Response, RequestHandler, Router } from "express";
import { VendorSignup } from "../controllers/vendor.signup.controller";
import { VendorLogin } from "../controllers/vendor.login.controller";
import getVendor from "../controllers/vendor-verify-token.controller";
import { vendor_token_verify } from "../middlewares/vendor-token_verify.middleware";
import vendor from "../controllers/vendor.controller";
// importprocessMediaUpload,  { productMediaFields } from "../config/CloudinaryStorage.config";
// import { AddProduct } from "../controllers/PostProduct";
import { processMediaUpload } from "../config/CloudinaryStorage.config";
import { ProductForm } from "../controllers/vendor-product-form.controller";
import { getVendorProduct } from "../controllers/getVendorProduct.controller";
import { deleteProduct } from "../controllers/vendor-delete-product.controller";
import { VendorProduct } from "../controllers/VendorProduct.controller";
import { getSingleProduct } from "../controllers/getSingleProduct.controller";
import { AllBanks } from "../controllers/getAllBanks.controller";
import { GetUserBankName } from "../controllers/getUserBankName.controller";
import { getAvailableSubCategories } from "../controllers/getRemainingCategories.controller";
import { updateStockStatus } from "../controllers/vendor-updateStockStatus.controller";
import { VendorSelectedCategory } from "../controllers/getVendorSelectedCategories.controller";
import {
  getVendorOrders,
//   updateVendorOrderStatus,
} from "../controllers/vendorOrder.controller";
import { updateVendorOrderStatus } from "../controllers/updateVendorOrderStatus.controller"; 
import { getVendorDashboard } from "../controllers/vendor-dashboard.controller";
import { Authlimiter, SearchProductlimiter, VendorBankNamelimiter, VendorPostAndDeleteProductlimiter, VendorProductlimiter } from "../helpers/express-rate-limit";

const router = Router();

router.post("/login", Authlimiter, VendorLogin);
router.post("/signup", Authlimiter, VendorSignup);
router.get("/token-verify",  vendor_token_verify, getVendor);
router.get("/", vendor_token_verify, vendor);

// router.post("/product", productMediaFields, AddProduct);
router.get("/products", SearchProductlimiter, vendor_token_verify, getVendorProduct);

router.get("/:vendorId/:businessName", VendorProduct);

// get all banks
router.get("/get-all-banks", AllBanks);

// selected categories
router.get("/selected-categories", vendor_token_verify, VendorSelectedCategory);

// available sub-categories
router.get("/available-subcategories", getAvailableSubCategories);

router.post("/get-user-bank-name",VendorBankNamelimiter, GetUserBankName);

router.get("/dashboard", VendorProductlimiter, vendor_token_verify, getVendorDashboard as unknown as RequestHandler);

// router.patch(
//   "/orders/:orderId/status",
//   vendor_token_verify,
//   updateVendorDashboardOrderStatus as unknown as RequestHandler,
// );

router.get("/orders", VendorProductlimiter, vendor_token_verify, getVendorOrders as unknown as RequestHandler);

router.patch("/orders/:orderId/status", vendor_token_verify, updateVendorOrderStatus as unknown as RequestHandler);

router.post("/product", VendorPostAndDeleteProductlimiter, vendor_token_verify, processMediaUpload, ProductForm);

router.delete("/delete/:productId", VendorPostAndDeleteProductlimiter, vendor_token_verify, deleteProduct);

router.get(
  "/product/:vendorId/:productId",
  vendor_token_verify,
  getSingleProduct,
);

router.patch("/product/:id/stock", vendor_token_verify, updateStockStatus);

export default router;
