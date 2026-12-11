import { logAudit } from "../audit/audit.service.js";
import prisma from "../config/prisma.js";
import { AppError } from "../middleware/errorHandler.js";
import { notifyEventCancelled } from "../notifications/notifications.dispatcher.js";
import { emitTicketsUpdated } from "../sockets/index.js";

const EDITABLE_STATUSES = ["DRAFT", "PUBLISHED"];

const ORGANIZER_SELECT = { select: { id: true, name: true } };

function assertCanManage(actor, event) {
  if (actor.role !== "ADMIN" && event.organizerId !== actor.id) {
    throw new AppError("You can only manage your own events", 403);
  }
}

async function findActiveEvent(id) {
  const event = await prisma.event.findFirst({
    where: { id, deletedAt: null },
  });
  if (!event) throw new AppError("Event not found", 404);
  return event;
}

function paginate(page, limit, total) {
  return { page, limit, total, totalPages: Math.ceil(total / limit) };
}

export async function createEvent(actor, data) {
  return prisma.$transaction(async (tx) => {
    const event = await tx.event.create({
      data: {
        ...data,
        tags: data.tags ?? [],
        organizerId: actor.id,
        availableTickets: data.totalTickets,
      },
    });

    await logAudit(
      {
        actorId: actor.id,
        action: "EVENT_CREATED",
        entityType: "Event",
        entityId: event.id,
      },
      tx,
    );

    return event;
  });
}

export async function listPublishedEvents({
  page,
  limit,
  category,
  tag,
  from,
  to,
  sortBy,
  order,
}) {
  const where = {
    status: "PUBLISHED",
    deletedAt: null,
    ...(category && { category }),
    ...(tag && { tags: { has: tag } }),
    ...((from || to) && {
      startsAt: { ...(from && { gte: from }), ...(to && { lte: to }) },
    }),
  };

  const [data, total] = await Promise.all([
    prisma.event.findMany({
      where,
      include: { organizer: ORGANIZER_SELECT },
      orderBy: { [sortBy]: order },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.event.count({ where }),
  ]);

  return { data, pagination: paginate(page, limit, total) };
}

export async function listMyEvents(actor, { page, limit }) {
  const where = { organizerId: actor.id, deletedAt: null };

  const [data, total] = await Promise.all([
    prisma.event.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.event.count({ where }),
  ]);

  return { data, pagination: paginate(page, limit, total) };
}

export async function getEventById(id, actor) {
  const event = await prisma.event.findFirst({
    where: { id, deletedAt: null },
    include: { organizer: ORGANIZER_SELECT },
  });
  if (!event) throw new AppError("Event not found", 404);

  if (event.status === "DRAFT") {
    const canSee =
      actor && (actor.role === "ADMIN" || actor.id === event.organizerId);
    if (!canSee) throw new AppError("Event not found", 404); // don't leak drafts
  }

  return event;
}

export async function updateEvent(actor, id, data) {
  const event = await findActiveEvent(id);
  assertCanManage(actor, event);

  if (!EDITABLE_STATUSES.includes(event.status)) {
    throw new AppError(
      `Cannot edit a ${event.status.toLowerCase()} event`,
      400,
    );
  }

  const startsAt = data.startsAt ?? event.startsAt;
  const endsAt = data.endsAt ?? event.endsAt;
  if (endsAt && endsAt <= startsAt) {
    throw new AppError("End date must be after start date", 400);
  }

  const delta =
    data.totalTickets !== undefined
      ? data.totalTickets - event.totalTickets
      : 0;

  // Atomic: the WHERE re-checks the latest DB values, so a booking that
  // happens between our read and this write can't be overwritten.
  const { count } = await prisma.event.updateMany({
    where: {
      id,
      deletedAt: null,
      status: { in: EDITABLE_STATUSES },
      availableTickets: { gte: Math.max(0, -delta) },
    },
    data: {
      ...data,
      ...(delta !== 0 && { availableTickets: { increment: delta } }),
    },
  });

  if (count === 0) {
    throw new AppError(
      "Cannot reduce total tickets below the number already booked",
      409,
    );
  }

  const updated = await prisma.event.findUnique({ where: { id } });
  if (delta !== 0) emitTicketsUpdated(id, updated.availableTickets);
  return updated;
}

export async function publishEvent(actor, id) {
  const event = await findActiveEvent(id);
  assertCanManage(actor, event);

  if (event.status !== "DRAFT") {
    throw new AppError("Only draft events can be published", 400);
  }
  if (event.startsAt <= new Date()) {
    throw new AppError("Cannot publish an event that has already started", 400);
  }

  return prisma.event.update({ where: { id }, data: { status: "PUBLISHED" } });
}

export async function cancelEvent(actor, id) {
  const event = await findActiveEvent(id);
  assertCanManage(actor, event);

  if (!EDITABLE_STATUSES.includes(event.status)) {
    throw new AppError(`Event is already ${event.status.toLowerCase()}`, 400);
  }

  const cancelled = await prisma.$transaction(async (tx) => {
    const updated = await tx.event.update({
      where: { id },
      data: { status: "CANCELLED" },
    });

    await logAudit(
      {
        actorId: actor.id,
        action: "EVENT_CANCELLED",
        entityType: "Event",
        entityId: id,
      },
      tx,
    );

    return updated;
  });

  notifyEventCancelled(cancelled);

  return cancelled;
}

export async function softDeleteEvent(actor, id) {
  const event = await findActiveEvent(id);
  assertCanManage(actor, event);

  await prisma.event.update({ where: { id }, data: { deletedAt: new Date() } });
}
