import { logAudit } from "../audit/audit.service.js";
import { comparePassword, hashPassword } from "../auth/auth.utils.js";
import prisma from "../config/prisma.js";
import { AppError } from "../middleware/errorHandler.js";

const USER_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
};

export async function getMe(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: USER_SELECT,
  });
  if (!user) throw new AppError("User not found", 404);
  return user;
}

export async function updateMe(userId, { name, email }) {
  if (email) {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing && existing.id !== userId) {
      throw new AppError("Email is already in use", 409);
    }
  }

  return prisma.user.update({
    where: { id: userId },
    data: {
      ...(name !== undefined && { name }),
      ...(email !== undefined && { email }),
    },
    select: USER_SELECT,
  });
}

export async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.deletedAt) throw new AppError("User not found", 404);

  const valid = await comparePassword(currentPassword, user.passwordHash);
  if (!valid) throw new AppError("Current password is incorrect", 400);

  const passwordHash = await hashPassword(newPassword);
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
  });
}

export async function listUsers({ page, limit }) {
  const where = { deletedAt: null };
  const [data, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: USER_SELECT,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.user.count({ where }),
  ]);

  return {
    data,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function changeUserRole(actorId, targetUserId, role) {
  if (actorId === targetUserId) {
    throw new AppError("You cannot change your own role", 400);
  }

  const target = await prisma.user.findUnique({ where: { id: targetUserId } });
  if (!target || target.deletedAt) throw new AppError("User not found", 404);

  return prisma.$transaction(async (tx) => {
    const updated = await tx.user.update({
      where: { id: targetUserId },
      data: { role },
      select: USER_SELECT,
    });

    await logAudit(
      {
        actorId,
        action: "USER_ROLE_CHANGED",
        entityType: "User",
        entityId: targetUserId,
        metadata: { from: target.role, to: role },
      },
      tx,
    );

    return updated;
  });
}

export async function setUserActive(actorId, targetUserId, isActive) {
  if (actorId === targetUserId) {
    throw new AppError("You cannot deactivate your own account", 400);
  }

  const target = await prisma.user.findUnique({ where: { id: targetUserId } });
  if (!target || target.deletedAt) throw new AppError("User not found", 404);

  return prisma.$transaction(async (tx) => {
    const updated = await tx.user.update({
      where: { id: targetUserId },
      data: { isActive },
      select: USER_SELECT,
    });

    if (!isActive) {
      await tx.refreshToken.updateMany({
        where: { userId: targetUserId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    return updated;
  });
}

export async function softDeleteUser(actorId, targetUserId) {
  if (actorId === targetUserId) {
    throw new AppError("You cannot delete your own account", 400);
  }

  const target = await prisma.user.findUnique({ where: { id: targetUserId } });
  if (!target || target.deletedAt) throw new AppError("User not found", 404);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: targetUserId },
      data: { deletedAt: new Date(), isActive: false },
    }),
    prisma.refreshToken.updateMany({
      where: { userId: targetUserId, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);
}
