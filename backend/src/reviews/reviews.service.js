import prisma from "../config/prisma.js";
import { AppError } from "../middleware/errorHandler.js";
import { notifyUsers } from "../notifications/notifications.dispatcher.js";

const USER_SELECT = { id: true, name: true, role: true };
const MENTION_EMAIL_REGEX = /@([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g;

async function resolveMentionedUserIds(
  comment,
  explicitIds = [],
  excludeIds = [],
) {
  const emails = [
    ...new Set(
      [...comment.matchAll(MENTION_EMAIL_REGEX)].map((m) => m[1].toLowerCase()),
    ),
  ];
  const ids = [...new Set(explicitIds)];

  if (emails.length === 0 && ids.length === 0) return [];

  const orConditions = [
    ...(emails.length > 0 ? [{ email: { in: emails } }] : []),
    ...(ids.length > 0 ? [{ id: { in: ids } }] : []),
  ];

  const users = await prisma.user.findMany({
    where: {
      isActive: true,
      deletedAt: null,
      OR: orConditions,
    },
    select: { id: true },
  });

  const excluded = new Set(excludeIds);
  return users.map((u) => u.id).filter((id) => !excluded.has(id));
}

export async function createReview(
  actor,
  { eventId, rating, comment, mentionedUserIds },
) {
  const event = await prisma.event.findFirst({
    where: { id: eventId, deletedAt: null },
    select: { id: true, title: true, organizerId: true },
  });
  if (!event) throw new AppError("Event not found", 404);

  const confirmedBooking = await prisma.booking.findFirst({
    where: {
      userId: actor.id,
      eventId,
      status: "CONFIRMED",
      deletedAt: null,
    },
    select: { id: true },
  });
  if (!confirmedBooking) {
    throw new AppError("You can only review events you have booked", 403);
  }

  const existing = await prisma.review.findFirst({
    where: {
      userId: actor.id,
      eventId,
      parentId: null,
      deletedAt: null,
    },
    select: { id: true },
  });
  if (existing) {
    throw new AppError("You have already reviewed this event", 409);
  }

  const review = await prisma.review.create({
    data: {
      userId: actor.id,
      eventId,
      rating,
      comment,
    },
    include: { user: { select: USER_SELECT } },
  });

  const notifications = [];
  if (event.organizerId !== actor.id) {
    notifications.push({
      userId: event.organizerId,
      type: "NEW_REVIEW",
      title: "New review on your event",
      message: `${actor.name} left a ${rating}-star review on "${event.title}".`,
    });
  }

  const mentionIds = await resolveMentionedUserIds(
    comment,
    mentionedUserIds,
    [actor.id, event.organizerId],
  );
  for (const userId of mentionIds) {
    notifications.push({
      userId,
      type: "REVIEW_MENTION",
      title: "You were mentioned in a review",
      message: `${actor.name} mentioned you in a review on "${event.title}".`,
    });
  }

  notifyUsers(notifications);

  return review;
}

export async function replyToReview(
  actor,
  reviewId,
  { comment, mentionedUserIds },
) {
  const parent = await prisma.review.findFirst({
    where: { id: reviewId, deletedAt: null },
    include: {
      event: {
        select: { id: true, title: true, organizerId: true, deletedAt: true },
      },
    },
  });
  if (!parent || parent.event.deletedAt) {
    throw new AppError("Review not found", 404);
  }

  if (parent.parentId !== null) {
    throw new AppError("Replies cannot have nested replies", 400);
  }

  if (actor.role !== "ADMIN" && parent.event.organizerId !== actor.id) {
    throw new AppError(
      "Only the event organizer or an admin can reply to this review",
      403,
    );
  }

  const existingReply = await prisma.review.findFirst({
    where: { parentId: reviewId, deletedAt: null },
    select: { id: true },
  });
  if (existingReply) {
    throw new AppError("This review already has a reply", 409);
  }

  const reply = await prisma.review.create({
    data: {
      userId: actor.id,
      eventId: parent.eventId,
      parentId: reviewId,
      comment,
    },
    include: { user: { select: USER_SELECT } },
  });

  const notifications = [];
  if (parent.userId !== actor.id) {
    notifications.push({
      userId: parent.userId,
      type: "REVIEW_REPLY",
      title: "New reply to your review",
      message: `${actor.name} replied to your review on "${parent.event.title}".`,
    });
  }

  const mentionIds = await resolveMentionedUserIds(
    comment,
    mentionedUserIds,
    [actor.id, parent.userId],
  );
  for (const userId of mentionIds) {
    notifications.push({
      userId,
      type: "REVIEW_MENTION",
      title: "You were mentioned in a review reply",
      message: `${actor.name} mentioned you in a reply on "${parent.event.title}".`,
    });
  }

  notifyUsers(notifications);

  return reply;
}

export async function listEventReviews(eventId, { page, limit }) {
  const event = await prisma.event.findFirst({
    where: { id: eventId, deletedAt: null },
    select: { id: true },
  });
  if (!event) throw new AppError("Event not found", 404);

  const where = { eventId, parentId: null, deletedAt: null };

  const [data, total] = await Promise.all([
    prisma.review.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        user: { select: USER_SELECT },
        replies: {
          where: { deletedAt: null },
          include: { user: { select: USER_SELECT } },
          orderBy: { createdAt: "asc" },
        },
      },
    }),
    prisma.review.count({ where }),
  ]);

  return {
    data,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function updateReview(actor, id, { rating, comment }) {
  const review = await prisma.review.findFirst({
    where: { id, deletedAt: null },
  });
  if (!review) throw new AppError("Review not found", 404);

  if (actor.role !== "ADMIN" && review.userId !== actor.id) {
    throw new AppError("You can only edit your own reviews", 403);
  }

  if (review.parentId !== null && rating !== undefined) {
    throw new AppError("Replies cannot have a rating", 400);
  }

  return prisma.review.update({
    where: { id },
    data: {
      ...(rating !== undefined && { rating }),
      ...(comment !== undefined && { comment }),
    },
    include: { user: { select: USER_SELECT } },
  });
}

export async function softDeleteReview(actor, id) {
  const review = await prisma.review.findFirst({
    where: { id, deletedAt: null },
  });
  if (!review) throw new AppError("Review not found", 404);

  if (actor.role !== "ADMIN" && review.userId !== actor.id) {
    throw new AppError("You can only delete your own reviews", 403);
  }

  const now = new Date();
  await prisma.$transaction(async (tx) => {
    await tx.review.update({
      where: { id },
      data: { deletedAt: now },
    });

    if (review.parentId === null) {
      await tx.review.updateMany({
        where: { parentId: id, deletedAt: null },
        data: { deletedAt: now },
      });
    }
  });
}
