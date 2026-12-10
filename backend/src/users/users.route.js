import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth.js";
import * as usersController from "./users.controller.js";

const router = Router();

router.use(authenticate);

// Own profile routes (placed before /:id routes)
router.get("/me", usersController.getMe);
router.patch("/me", usersController.updateMe);
router.patch("/me/password", usersController.changePassword);

// Admin-only routes
router.get("/", authorize("ADMIN"), usersController.listUsers);
router.patch("/:id/role", authorize("ADMIN"), usersController.changeUserRole);
router.patch("/:id/status", authorize("ADMIN"), usersController.setUserActive);
router.delete("/:id", authorize("ADMIN"), usersController.softDeleteUser);

export default router;
