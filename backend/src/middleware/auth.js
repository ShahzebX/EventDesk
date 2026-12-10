import { verifyAccessToken } from "../auth/auth.utils.js";
import prisma from "../config/prisma.js";
import { AppError } from "./errorHandler.js";

export async function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer "))
    throw new AppError("Authentication required", 401);

  const token = header.slice(7);
  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch (error) {
    throw new AppError("Invalid or expired access token", 401);
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      deletedAt: true,
    },
  });

  if (!user || user.deletedAt || !user.isActive)
    throw new AppError("Account is unavailable", 401);

  req.user = user;
  next();
}

export async function optionalAuthenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return next();

  let payload;
  try {
    payload = verifyAccessToken(header.slice(7));
  } catch {
    return next();
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { id: true, name: true, email: true, role: true, isActive: true, deletedAt: true },
  });

  if (user && !user.deletedAt && user.isActive) req.user = user;
  next();
}

export function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) throw new AppError("Authentication required", 401);

    if (!roles.includes(req.user.role)) throw new AppError("Forbidden", 403);

    next();
  };
}
