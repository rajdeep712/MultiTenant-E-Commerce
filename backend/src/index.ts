import "dotenv/config";
import express, { Request, Response } from "express";
import cookieParser from "cookie-parser";
import authRouter from "./routes/auth.routes.js";
import sellerRouter from "./routes/seller.routes.js";
import productRouter from "./routes/product.routes.js";
import dashboardRouter from "./routes/dashboard.routes.js";
import couponRouter from "./routes/coupon.routes.js";
import marketplaceRouter from "./routes/marketplace.routes.js";
import reviewRouter from "./routes/review.routes.js";
import cartRouter from "./routes/cart.routes.js";
import storeCartRouter from "./routes/store-cart.routes.js";
import checkoutRouter from "./routes/checkout.routes.js";
import orderRouter from "./routes/order.routes.js";
import webhookRouter from "./routes/webhook.routes.js";
import addressRouter from "./routes/address.routes.js";
import locationRouter from "./routes/location.routes.js";
import adminRouter from "./routes/admin.routes.js";
import analyticsRouter from "./routes/analytics.routes.js";
import { errorHandler } from "./middleware/errorHandler.js";
import cors from "cors";
import { serverAdapter } from "../bullBoard.js";
// await connectDB();
const PORT = process.env.PORT || 3500;

const app = express();
app.use(
  cors({
    origin: process.env.CLIENT_URL! || "https://marketly.local",
    credentials: true,
    exposedHeaders: ["X-Export-Count", "Content-Disposition"],
  }),
);

app.use(cookieParser());

// Cashfree signs the exact raw bytes, so this mount must precede express.json().
app.use(
  "/api/webhooks",
  express.raw({ type: () => true, limit: "2mb" }),
  webhookRouter,
);

app.use(express.json());

if (process.env.TRACE_REQUESTS === "true") {
  app.use((req: Request, res: Response, next) => {
    const started = Date.now();
    console.log(`[REQ] ${new Date().toISOString()} ${req.method} ${req.originalUrl}`);
    res.on("finish", () => {
      console.log(
        `[RES] ${new Date().toISOString()} ${res.statusCode} ${Date.now() - started}ms ${req.method} ${req.originalUrl}`,
      );
    });
    next();
  });
}

app.get("/", (req: Request, res: Response) => {
  res.send("Hello World 123");
});

console.log("INdex")

app.use("/api/auth", authRouter);
app.use("/api/analytics", analyticsRouter);
app.use("/api/seller", sellerRouter);
app.use("/api/dashboard", productRouter);
app.use("/api/dashboard", couponRouter);
app.use("/api/dashboard", dashboardRouter);
app.use("/api/marketplace", marketplaceRouter);
app.use("/api/marketplace", reviewRouter);
app.use("/api/cart", cartRouter);
app.use("/api/store-carts", storeCartRouter);
app.use("/api/checkout", checkoutRouter);
app.use("/api/orders", orderRouter);
app.use("/api/addresses", addressRouter);
app.use("/api/location", locationRouter);
app.use("/api/admin", adminRouter);

app.use("/admin/queues", serverAdapter.getRouter());

// The product import runs off the request path. Start the worker here as well,
// so a bulk upload is processed even when only the API process is running.
void import("./workers/productImport.worker.js");
void import("./workers/searchSync.worker.js");

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server running url : http://localhost:${PORT}`);
});
