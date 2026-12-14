import { parse } from "../utils/validate.js";
import {
  loginSchema,
  refreshSchema,
  registerSchema,
} from "../auth/auth.schema.js";
import * as authService from "./auth.service.js";

export async function register(req, res) {
  const data = parse(registerSchema, req.body);
  const result = await authService.register(data);
  res.status(201).json(result);
}

export async function login(req, res) {
  const data = parse(loginSchema, req.body);
  const result = await authService.login(data);
  res.status(200).json(result);
}

export async function refresh(req, res) {
  const { refreshToken } = parse(refreshSchema, req.body);
  const result = await authService.refresh(refreshToken);
  res.status(200).json(result);
}

export async function logout(req, res) {
  const { refreshToken } = parse(refreshSchema, req.body);
  await authService.logout(refreshToken);
  res.status(204).send();
}
