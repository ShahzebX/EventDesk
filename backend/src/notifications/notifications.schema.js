import { z } from "zod";

const NOTIFICATION_TYPES = [
  "BOOKING_CONFIRMED",
  "EVENT_CANCELLED",
  "NEW_REVIEW",
  "REVIEW_REPLY",
  "REVIEW_MENTION",
  "EVENT_REMINDER",
];

export const listNotificationsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  type: z.enum(NOTIFICATION_TYPES).optional(),
  // Don't use z.coerce.boolean(): it turns the string "false" into true.
  isRead: z
    .enum(["true", "false"])
    .transform((value) => value === "true")
    .optional(),
});

export const setReadStateSchema = z.object({
  isRead: z.boolean(),
});
