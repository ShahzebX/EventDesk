import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth.js";
import * as reviewsController from "./reviews.controller.js";

const router = Router();

router.get("/event/:eventId", reviewsController.listByEvent);

router.post("/", authenticate, reviewsController.create);
router.post(
  "/:id/reply",
  authenticate,
  authorize("ORGANIZER", "ADMIN"),
  reviewsController.reply,
);
router.patch("/:id", authenticate, reviewsController.update);
router.delete("/:id", authenticate, reviewsController.remove);

export default router;
