import { Queue } from "bullmq";
import { getRedisConnection } from "../config/redis.js";

export const QUEUE_NAMES = {
  NOTIFICATIONS: "notifications",
  EVENTS: "events-maintenance",
};

const DEFAULT_JOB_OPTIONS = {
  attempts: 3,
  backoff: { type: "exponential", delay: 2000 },
  removeOnComplete: 100,
  removeOnFail: 200,
};

let notificationsQueue;
let eventsQueue;

export function getNotificationsQueue() {
  if (!notificationsQueue) {
    notificationsQueue = new Queue(QUEUE_NAMES.NOTIFICATIONS, {
      connection: getRedisConnection(),
      defaultJobOptions: DEFAULT_JOB_OPTIONS,
    });
  }
  return notificationsQueue;
}

export function getEventsQueue() {
  if (!eventsQueue) {
    eventsQueue = new Queue(QUEUE_NAMES.EVENTS, {
      connection: getRedisConnection(),
      defaultJobOptions: DEFAULT_JOB_OPTIONS,
    });
  }
  return eventsQueue;
}

export async function closeQueues() {
  await Promise.all([notificationsQueue?.close(), eventsQueue?.close()]);
  notificationsQueue = undefined;
  eventsQueue = undefined;
}
