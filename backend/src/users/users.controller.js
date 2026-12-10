import { AppError } from "../middleware/errorHandler.js";
import {
  changePasswordSchema,
  changeRoleSchema,
  changeStatusSchema,
  listUsersQuerySchema,
  updateProfileSchema,
} from "./users.schema.js";
import * as usersService from "./users.service.js";

function parse(schema, input) {
  const result = schema.safeParse(input);
  if (!result.success) throw new AppError(result.error.issues[0].message, 400);
  return result.data;
}

export async function getMe(req, res) {
  const user = await usersService.getMe(req.user.id);
  res.json(user);
}

export async function updateMe(req, res) {
  const data = parse(updateProfileSchema, req.body);
  const user = await usersService.updateMe(req.user.id, data);
  res.json(user);
}

export async function changePassword(req, res) {
  const data = parse(changePasswordSchema, req.body);
  await usersService.changePassword(req.user.id, data);
  res.status(204).send();
}

export async function listUsers(req, res) {
  const query = parse(listUsersQuerySchema, req.query);
  const result = await usersService.listUsers(query);
  res.json(result);
}

export async function changeUserRole(req, res) {
  const { role } = parse(changeRoleSchema, req.body);
  const user = await usersService.changeUserRole(
    req.user.id,
    req.params.id,
    role,
  );
  res.json(user);
}

export async function setUserActive(req, res) {
  const { isActive } = parse(changeStatusSchema, req.body);
  const user = await usersService.setUserActive(
    req.user.id,
    req.params.id,
    isActive,
  );
  res.json(user);
}

export async function softDeleteUser(req, res) {
  await usersService.softDeleteUser(req.user.id, req.params.id);
  res.status(204).send();
}
