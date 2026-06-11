import express, {Request, Response} from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";

// import { connectDB } from "./db/connect.js";
// import { AuthRouter } from "./routes/AuthRoute.js";

dotenv.config();
// await connectDB();
const PORT = process.env.PORT || 3500;

const app = express();

app.use(cookieParser());
app.use(express.json());

app.get("/", (req:Request, res:Response) => {
  res.send("Hello World 123");
});

// app.use("/api/auth", AuthRouter);

app.listen(PORT, () => {
  console.log(`Server running url : http://localhost:${PORT}`);
});
