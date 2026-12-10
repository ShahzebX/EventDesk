import { Router } from "express";
import {
  authenticate,
  authorize,
  optionalAuthenticate,
} from "../middleware/auth.js";
import * as eventsController from "./events.controller.js";

const router = Router();
const canManage = [authenticate, authorize("ORGANIZER", "ADMIN")];

router.get("/", eventsController.listPublished);
router.get("/mine", canManage, eventsController.listMine); // must come before /:id
router.get("/:id", optionalAuthenticate, eventsController.getById);

router.post("/", canManage, eventsController.create);
router.patch("/:id", canManage, eventsController.update);
router.patch("/:id/publish", canManage, eventsController.publish);
router.patch("/:id/cancel", canManage, eventsController.cancel);
router.delete("/:id", canManage, eventsController.remove);

export default router;
