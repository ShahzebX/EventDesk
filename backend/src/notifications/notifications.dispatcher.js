import { getNotificationsQueue } from "../jobs/queues.js";

function enqueueNotification(jobName, data) {
  getNotificationsQueue()
    .add(jobName, data)
    .catch((error) => {
      console.error(`[bullmq:enqueue:${jobName}] failed:`, error);
    });
}

export function notifyBookingConfirmed(booking) {
  enqueueNotification("booking-confirmed", {
    bookingId: booking.id,
    userId: booking.userId,
    quantity: booking.quantity,
    eventTitle: booking.event.title,
  });
}

export function notifyEventCancelled(event) {
  enqueueNotification("event-cancelled", {
    eventId: event.id,
    eventTitle: event.title,
  });
}

export function notifyUsers(items) {
  if (!items.length) return;
  enqueueNotification("send-notifications", { items });
}
