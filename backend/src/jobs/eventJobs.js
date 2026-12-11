import { env } from "../config/env.js";
import prisma from "../config/prisma.js";
import { createNotifications } from "../notifications/notifications.service.js";

export async function sendEventReminders() {
  const now = new Date();
  const windowEnd = new Date(now.getTime() + env.REMINDER_LEAD_HOURS * 60 * 60 * 1000);

  const upcomingEvents = await prisma.event.findMany({
    where: {
      status: "PUBLISHED",
      deletedAt: null,
      reminderSentAt: null,
      startsAt: { gt: now, lte: windowEnd },
    },
    select: { id: true, title: true, startsAt: true },
  });

  let remindersSent = 0;

  for (const event of upcomingEvents) {
    // Atomic claim prevents duplicate reminders if two workers overlap.
    const { count } = await prisma.event.updateMany({
      where: { id: event.id, status: "PUBLISHED", deletedAt: null, reminderSentAt: null },
      data: { reminderSentAt: now },
    });
    if (count === 0) continue;

    const bookings = await prisma.booking.findMany({
      where: { eventId: event.id, status: "CONFIRMED", deletedAt: null },
      select: { userId: true },
      distinct: ["userId"],
    });

    if (bookings.length === 0) continue;

    await createNotifications(
      bookings.map(({ userId }) => ({
        userId,
        type: "EVENT_REMINDER",
        title: "Upcoming event reminder",
        message: `Reminder: "${event.title}" starts at ${event.startsAt.toISOString()}.`,
      })),
    );

    remindersSent += bookings.length;
  }

  return { eventsProcessed: upcomingEvents.length, remindersSent };
}

export async function completePastEvents() {
  const now = new Date();

  const { count } = await prisma.event.updateMany({
    where: {
      status: "PUBLISHED",
      deletedAt: null,
      OR: [
        { endsAt: { not: null, lte: now } },
        { endsAt: null, startsAt: { lte: now } },
      ],
    },
    data: { status: "COMPLETED" },
  });

  return { completedCount: count };
}
