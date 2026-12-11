import prisma from "../config/prisma.js";

export function logAudit(
  { actorId = null, action, entityType, entityId, metadata },
  db = prisma,
) {
  return db.auditLog.create({
    data: { actorId, action, entityType, entityId, metadata: metadata ?? undefined },
  });
}

export async function listAuditLogs({
  page,
  limit,
  actorId,
  action,
  entityType,
  entityId,
}) {
  const where = {
    ...(actorId && { actorId }),
    ...(action && { action }),
    ...(entityType && { entityType }),
    ...(entityId && { entityId }),
  };

  const [data, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        actor: {
          select: { id: true, name: true, email: true, role: true },
        },
      },
    }),
    prisma.auditLog.count({ where }),
  ]);

  return {
    data,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}
