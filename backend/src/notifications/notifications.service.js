import prisma from "../config/prisma.js";
import { AppError } from "../middleware/errorHandler.js";
import { emitToUser } from "../sockets/index.js";

// items: [{ userId, type, title, message }]
export async function createNotifications(items) {
  if (items.length === 0) return [];

  const created = await prisma.notification.createManyAndReturn({ data: items });
  for (const notification of created) {
    emitToUser(notification.userId, "notification:new", notification);
  }
  return created;
}

export async function listNotifications(userId, { page, limit, type, isRead }) {
  const where = {
    userId,
    ...(type && { type }),
    ...(isRead !== undefined && { isRead }),
  };

  const [data, total, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.notification.count({ where }),
    prisma.notification.count({ where: { userId, isRead: false } }),
  ]);

  return {
    data,
    unreadCount,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function setReadState(userId, id, isRead) {
  // userId in the WHERE = ownership check; others' notifications look "not found".
  const { count } = await prisma.notification.updateMany({
    where: { id, userId },
    data: { isRead },
  });
  if (count === 0) throw new AppError("Notification not found", 404);

  return prisma.notification.findUnique({ where: { id } });
}
