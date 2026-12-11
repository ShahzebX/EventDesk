import cors from "cors";
import express from "express";
import authRoutes from "./auth/auth.routes.js";
import userRoutes from "./users/users.route.js";
import eventRoutes from "./events/events.routes.js";
import bookingRoutes from "./bookings/bookings.routes.js";
import notificationRoutes from "./notifications/notifications.routes.js";
import reviewRoutes from "./reviews/reviews.routes.js";
import auditRoutes from "./audit/audit.routes.js";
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
app.use("/api/users", userRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/audit-logs", auditRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
