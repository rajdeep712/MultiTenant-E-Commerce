import "dotenv/config";
import express, {Request, Response} from "express";
import cookieParser from "cookie-parser";
import authRouter from "./routes/auth.routes.js";
// await connectDB();
const PORT = process.env.PORT || 3500;

const app = express();

app.use(cookieParser());
app.use(express.json());

app.get("/", (req:Request, res:Response) => {
  res.send("Hello World 123");
});

app.use("/api/auth", authRouter);

app.listen(PORT, () => {
  console.log(`Server running url : http://localhost:${PORT}`);
});
