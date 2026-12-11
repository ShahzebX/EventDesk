import { z } from "zod";

export const createReviewSchema = z.object({
  eventId: z.uuid("Invalid event id"),
  rating: z
    .number()
    .int("Rating must be a whole number")
    .min(1, "Rating must be between 1 and 5")
    .max(5, "Rating must be between 1 and 5"),
  comment: z
    .string()
    .trim()
    .min(1, "Comment is required")
    .max(1000, "Comment is too long"),
  mentionedUserIds: z.array(z.uuid()).optional(),
});

export const createReplySchema = z.object({
  comment: z
    .string()
    .trim()
    .min(1, "Reply comment is required")
    .max(1000, "Reply is too long"),
  mentionedUserIds: z.array(z.uuid()).optional(),
});

export const updateReviewSchema = z
  .object({
    rating: z
      .number()
      .int("Rating must be a whole number")
      .min(1, "Rating must be between 1 and 5")
      .max(5, "Rating must be between 1 and 5")
      .optional(),
    comment: z
      .string()
      .trim()
      .min(1, "Comment is required")
      .max(1000, "Comment is too long")
      .optional(),
  })
  .refine((data) => data.rating !== undefined || data.comment !== undefined, {
    message: "Provide at least rating or comment to update",
  });

export const listReviewsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
