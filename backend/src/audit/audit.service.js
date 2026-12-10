import prisma from "../config/prisma.js";

export function logAudit(
  { actorId = null, action, entityType, entityId, metadata },
  db = prisma,
) {
  return db.auditLog.create({
    data: { actorId, action, entityType, entityId, metadata: metadata ?? undefined },
  });
}
