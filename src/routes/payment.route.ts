import { token_verify } from "../middlewares/token_verify.middleware";
import express from "express";
import { verifyReference } from "../controllers/verifyReference.controller";
const router = express.Router();

router.get('/verify/:reference', token_verify,  verifyReference)

export default router;
