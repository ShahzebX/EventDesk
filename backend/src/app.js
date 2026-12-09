import cors from "cors";
import express from "express";
import authRoutes from "./auth/auth.routes.js";
import { env } from "./config/env.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";

const app = express();

// app.use(
//   cors({
//     origin: env.CLIENT_URL,
//     credentials: true,
//   }),
// );
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
