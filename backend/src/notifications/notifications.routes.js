import { Router } from "express";
import { authenticate } from "../middleware/auth.js";
import * as notificationsController from "./notifications.controller.js";

const router = Router();

router.use(authenticate);

router.get("/", notificationsController.list);
router.patch("/:id", notificationsController.setReadState);

export default router;
