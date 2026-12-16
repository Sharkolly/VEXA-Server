import dotenv from "dotenv";
import express, { Response, Request } from "express";

import http from "http";
import cors from "cors";
import bodyParser from "body-parser";
import morgan from "morgan";
// import logger from "./helper/logger";

import errorHandler from "./middlewares/errorhandler.middleware";
import auth_route from "./routes/auth.route";
import vendor_route from "./routes/vendor.route";
import payment_route from "./routes/payment.route";
import product_route from "./routes/product.route";
import admin_route from "./routes/admin.route";
// import order_route from "./routes/order.route";
import logger from "./config/logger";
import connectToMongoDB from "./config/mongodb.config";
// import Payment from "./models/Payment";
// import path from "path";
import { handlePaystackWebhook } from "./controllers/PaystackWebhook.controller";
import { Authlimiter } from "./helpers/express-rate-limit";
// import { initSocket } from "./helpers/socket";

dotenv.config();

const app = express();
const server = http.createServer(app);


app.use(
  cors({
    origin: [
      "http://localhost:5173",
      "http://localhost:5174",
      "https://fexa-store.vercel.app",
      "https://fexa-shop.vercel.app",
      "https://client-six-liard-83.vercel.app",
      "https://vexa-shop.vercel.app",
      "https://vexa-admin.vercel.app",
      "https://fexa-admin.vercel.app",
      "admin-phi-eight-59.vercel.app",
      "*",
    ],
    credentials: true,
  }),
);


// app.use(
//   "/api/products/webhook",
//   express.raw({
//     type: "application/json",
//   }),
// );


// app.use(
//   express.json({
//     verify: (req: Request, res: Response, buf) => {
//       req.rawBody = buf;
//     },
//   })
// );

app.post(
  "/api/webhooks/paystack",
  express.raw({ type: "application/json" }),
  handlePaystackWebhook
);

app.use(bodyParser.json());
app.use(morgan("dev"));

// middleware
app.use(errorHandler);

app.use("/api/payment",  payment_route,);
app.use("/api/admin",  admin_route,);
app.use("/api/user",  auth_route);
app.use("/api/vendor", vendor_route);
app.use("/api/products", product_route);

app.get("/", (req: Request, res: Response) => {
  res.json("Hello World");
});

const PORT = process.env.PORT || 5001;

const start_server = async () => {
  server.listen(PORT, () => {
    // initSocket(server);
    connectToMongoDB();
    logger.info("Server active on Port 5001");
  });
};

start_server();
