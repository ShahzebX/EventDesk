import { logAudit } from "../audit/audit.service.js";
import prisma from "../config/prisma.js";
import { AppError } from "../middleware/errorHandler.js";
import { notifyBookingConfirmed } from "../notifications/notifications.dispatcher.js";
import { emitTicketsUpdated } from "../sockets/index.js";

const EVENT_SUMMARY = {
  select: { id: true, title: true, venue: true, startsAt: true, status: true },
};

export async function createBooking(actor, { eventId, quantity }) {
  const result = await prisma.$transaction(async (tx) => {
    const event = await tx.event.findFirst({
      where: { id: eventId, deletedAt: null },
    });
    if (!event) throw new AppError("Event not found", 404);
    if (event.status !== "PUBLISHED") {
      throw new AppError(
        "Tickets can only be booked for published events",
        400,
      );
    }
    if (event.startsAt <= new Date()) {
      throw new AppError("This event has already started", 400);
    }

    // Atomic decrement guarded by the WHERE clause. Postgres row-locks the event
    // and re-checks availableTickets >= quantity against the latest committed
    // value, so concurrent requests can never push the count below zero.
    const { count } = await tx.event.updateMany({
      where: {
        id: eventId,
        status: "PUBLISHED",
        deletedAt: null,
        availableTickets: { gte: quantity },
      },
      data: { availableTickets: { decrement: quantity } },
    });
    if (count === 0) throw new AppError("Not enough tickets available", 409);

    const { availableTickets } = await tx.event.findUnique({
      where: { id: eventId },
      select: { availableTickets: true },
    });

    const created = await tx.booking.create({
      data: {
        userId: actor.id,
        eventId,
        quantity,
        totalPriceCents: quantity * event.ticketPriceCents,
      },
      include: { event: EVENT_SUMMARY },
    });

    await logAudit(
      {
        actorId: actor.id,
        action: "BOOKING_CREATED",
        entityType: "Booking",
        entityId: created.id,
        metadata: { eventId, quantity },
      },
      tx,
    );

    return { booking: created, availableTickets };
  });

  notifyBookingConfirmed(result.booking);
  emitTicketsUpdated(eventId, result.availableTickets);

  return result.booking;
}

export async function listMyBookings(actor, { page, limit, status }) {
  const where = {
    userId: actor.id,
    deletedAt: null,
    ...(status && { status }),
  };

  const [data, total] = await Promise.all([
    prisma.booking.findMany({
      where,
      include: { event: EVENT_SUMMARY },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.booking.count({ where }),
  ]);

  return {
    data,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function getBookingById(actor, id) {
  const booking = await prisma.booking.findFirst({
    where: { id, deletedAt: null },
    include: { event: EVENT_SUMMARY },
  });
  if (!booking || (actor.role !== "ADMIN" && booking.userId !== actor.id)) {
    throw new AppError("Booking not found", 404);
  }
  return booking;
}

export async function cancelBooking(actor, id) {
  const booking = await getBookingById(actor, id); // also enforces own-or-admin

  if (booking.status === "CANCELLED") {
    throw new AppError("Booking is already cancelled", 400);
  }
  if (
    booking.event.status === "COMPLETED" ||
    booking.event.startsAt <= new Date()
  ) {
    throw new AppError(
      "Cannot cancel a booking for an event that has already started",
      400,
    );
  }

  const result = await prisma.$transaction(async (tx) => {
    // Conditional update: if two cancel requests race, only one flips the
    // status, so tickets are returned to the pool exactly once.
    const { count } = await tx.booking.updateMany({
      where: { id, status: "CONFIRMED" },
      data: { status: "CANCELLED" },
    });
    if (count === 0) throw new AppError("Booking is already cancelled", 409);

    const { availableTickets } = await tx.event.update({
      where: { id: booking.eventId },
      data: { availableTickets: { increment: booking.quantity } },
      select: { availableTickets: true },
    });

    await logAudit(
      {
        actorId: actor.id,
        action: "BOOKING_CANCELLED",
        entityType: "Booking",
        entityId: id,
        metadata: { eventId: booking.eventId, quantity: booking.quantity },
      },
      tx,
    );

    return {
      booking: await tx.booking.findUnique({
        where: { id },
        include: { event: EVENT_SUMMARY },
      }),
      availableTickets,
    };
  });

  emitTicketsUpdated(booking.eventId, result.availableTickets);

  return result.booking;
}
