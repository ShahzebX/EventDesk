import { Router } from "express";
import { authenticate } from "../middleware/auth.js";
import * as bookingsController from "./bookings.controller.js";

const router = Router();

router.use(authenticate); // all roles may book; ownership is enforced in the service

router.post("/", bookingsController.create);
router.get("/me", bookingsController.listMine); // must stay above /:id
router.get("/:id", bookingsController.getById);
router.patch("/:id/cancel", bookingsController.cancel);

export default router;
