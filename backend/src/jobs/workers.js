import { Worker } from "bullmq";
import prisma from "../config/prisma.js";
import { getRedisConnection } from "../config/redis.js";
import { createNotifications } from "../notifications/notifications.service.js";
import { completePastEvents, sendEventReminders } from "./eventJobs.js";
import { closeQueues, getEventsQueue, QUEUE_NAMES } from "./queues.js";

let notificationsWorker;
let eventsWorker;

async function handleNotificationJob(job) {
  switch (job.name) {
    case "booking-confirmed": {
      const { userId, quantity, eventTitle } = job.data;
      await createNotifications([
        {
          userId,
          type: "BOOKING_CONFIRMED",
          title: "Booking confirmed",
          message: `Your booking for ${quantity} ticket(s) to "${eventTitle}" is confirmed.`,
        },
      ]);
      return;
    }

    case "event-cancelled": {
      const { eventId, eventTitle } = job.data;
      const bookings = await prisma.booking.findMany({
        where: { eventId, status: "CONFIRMED", deletedAt: null },
        select: { userId: true },
        distinct: ["userId"],
      });

      await createNotifications(
        bookings.map(({ userId }) => ({
          userId,
          type: "EVENT_CANCELLED",
          title: "Event cancelled",
          message: `"${eventTitle}" has been cancelled by the organizer.`,
        })),
      );
      return;
    }

    case "send-notifications": {
      await createNotifications(job.data.items);
      return;
    }

    default:
      throw new Error(`Unknown notification job: ${job.name}`);
  }
}

async function handleEventJob(job) {
  switch (job.name) {
    case "send-event-reminders":
      return sendEventReminders();
    case "complete-past-events":
      return completePastEvents();
    default:
      throw new Error(`Unknown event job: ${job.name}`);
  }
}

export async function startJobs() {
  const connection = getRedisConnection();

  notificationsWorker = new Worker(QUEUE_NAMES.NOTIFICATIONS, handleNotificationJob, {
    connection,
    concurrency: 5,
  });

  eventsWorker = new Worker(QUEUE_NAMES.EVENTS, handleEventJob, {
    connection,
    concurrency: 1,
  });

  for (const worker of [notificationsWorker, eventsWorker]) {
    worker.on("failed", (job, err) => {
      console.error(`[bullmq:${worker.name}] job ${job?.name} (${job?.id}) failed:`, err);
    });
  }

  const eventsQueue = getEventsQueue();

  await eventsQueue.upsertJobScheduler(
    "send-event-reminders",
    { pattern: "*/15 * * * *" },
    { name: "send-event-reminders" },
  );

  await eventsQueue.upsertJobScheduler(
    "complete-past-events",
    { pattern: "*/5 * * * *" },
    { name: "complete-past-events" },
  );
}

export async function stopJobs() {
  await Promise.all([notificationsWorker?.close(), eventsWorker?.close()]);
  notificationsWorker = undefined;
  eventsWorker = undefined;
  await closeQueues();
}
