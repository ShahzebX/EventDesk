import { parse } from "../utils/validate.js";
import { listNotificationsQuerySchema, setReadStateSchema } from "./notifications.schema.js";
import * as notificationsService from "./notifications.service.js";

export async function list(req, res) {
  const query = parse(listNotificationsQuerySchema, req.query);
  res.json(await notificationsService.listNotifications(req.user.id, query));
}

export async function setReadState(req, res) {
  const { isRead } = parse(setReadStateSchema, req.body);
  res.json(await notificationsService.setReadState(req.user.id, req.params.id, isRead));
}
