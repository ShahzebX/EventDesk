import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth.js";
import * as auditController from "./audit.controller.js";

const router = Router();

router.use(authenticate, authorize("ADMIN"));

router.get("/", auditController.list);

export default router;
