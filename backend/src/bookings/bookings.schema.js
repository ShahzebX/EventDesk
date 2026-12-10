import { z } from "zod";

export const createBookingSchema = z.object({
  eventId: z.uuid("Invalid event id"),
  quantity: z
    .number()
    .int("Quantity must be a whole number")
    .min(1, "Quantity must be at least 1")
    .max(10, "You can book at most 10 tickets at once"),
});

export const listBookingsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(["CONFIRMED", "CANCELLED"]).optional(),
});
