import "dotenv/config";
import express, { Request, Response } from "express";
import cookieParser from "cookie-parser";
import authRouter from "./routes/auth.routes.js";
import sellerRouter from "./routes/seller.routes.js";
import { errorHandler } from "./middleware/errorHandler.js";
// await connectDB();
const PORT = process.env.PORT || 3500;

const app = express();

app.use(cookieParser());
app.use(express.json());

app.get("/", (req: Request, res: Response) => {
  res.send("Hello World 123");
});

app.use("/api/auth", authRouter);
app.use("/api/seller", sellerRouter);

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server running url : http://localhost:${PORT}`);
});
