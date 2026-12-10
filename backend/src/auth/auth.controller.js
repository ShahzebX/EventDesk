import { AppError } from "../middleware/errorHandler.js";
import {
  loginSchema,
  refreshSchema,
  registerSchema,
} from "../auth/auth.schema.js";
import * as authService from "./auth.service.js";

function parseBody(schema, body) {
  const result = schema.safeParse(body);
  if (!result.success) throw new AppError(result.error.issues[0].message, 400);
  return result.data;
}

export async function register(req, res) {
  const data = parseBody(registerSchema, req.body);
  const result = await authService.register(data);
  res.status(201).json(result);
}

export async function login(req, res) {
  const data = parseBody(loginSchema, req.body);
  const result = await authService.login(data);
  res.status(200).json(result);
}

export async function refresh(req, res) {
  const { refreshToken } = parseBody(refreshSchema, req.body);
  const result = await authService.refresh(refreshToken);
  res.status(200).json(result);
}

export async function logout(req, res) {
  const { refreshToken } = parseBody(refreshSchema, req.body);
  await authService.logout(refreshToken);
  res.status(204).send();
}
