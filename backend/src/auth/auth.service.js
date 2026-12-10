import prisma from "../config/prisma.js";
import { AppError } from "../middleware/errorHandler.js";
import {
  comparePassword,
  hashPassword,
  signAccessToken,
  hashToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../auth/auth.utils.js";

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
  };
}

async function issueTokens(user) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    },
  });
  return { accessToken, refreshToken };
}

export async function register({ name, email, password, role }) {
  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser)
    throw new AppError("A user already exists with this email address", 409);

  const passwordHash = await hashPassword(password);
  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role,
    },
  });

  const tokens = await issueTokens(user);
  return { user: sanitizeUser(user), ...tokens };
}

export async function login({ email, password }) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || user.deletedAt)
    throw new AppError("Invalid email or password", 401);

  const valid = await comparePassword(password, user.passwordHash);
  if (!valid) throw new AppError("Invalid email or password", 401);

  if (!user.isActive) throw new AppError("Account is deactivated", 403);

  const tokens = await issueTokens(user);
  return { user: sanitizeUser(user), ...tokens };
}

export async function refresh(refreshToken) {
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch (error) {
    throw new AppError("Invalid or expired refresh token", 401);
  }

  const tokenHash = hashToken(refreshToken);
  const stored = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (
    !stored ||
    stored.revokedAt ||
    stored.expiresAt < new Date() ||
    stored.userId !== payload.sub
  )
    throw new AppError("Invalid or expired refresh token", 401);

  if (!stored.user.isActive || stored.user.deletedAt)
    throw new AppError("Account is unavailable", 403);

  const accessToken = signAccessToken(stored.user);
  const newRefreshToken = signRefreshToken(stored.user);

  await prisma.$transaction([
    prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    }),
    prisma.refreshToken.create({
      data: {
        userId: stored.user.id,
        tokenHash: hashToken(newRefreshToken),
        expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
      },
    }),
  ]);
  return { accessToken, refreshToken: newRefreshToken };
}

export async function logout(refreshToken) {
  await prisma.refreshToken.updateMany({
    where: { tokenHash: hashToken(refreshToken), revokedAt: null },
    data: { revokedAt: new Date() },
  });
}
