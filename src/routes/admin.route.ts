import { Router } from "express";
import { Authlimiter } from "../helpers/express-rate-limit";
import { verifyVendor } from "../controllers/admin/verifyvendor.controller";

const router = Router();

router.get("/:id/activate", Authlimiter, verifyVendor);

export default router;
