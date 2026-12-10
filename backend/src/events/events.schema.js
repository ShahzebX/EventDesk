import { z } from "zod";

const eventFields = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters"),
  description: z.string().trim().min(1, "Description is required"),
  venue: z.string().trim().min(1, "Venue is required"),
  startsAt: z.coerce
    .date()
    .refine((d) => d > new Date(), "Start date must be in the future"),
  endsAt: z.coerce.date().optional(),
  ticketPriceCents: z.number().int().min(0, "Price cannot be negative"),
  totalTickets: z.number().int().min(1, "There must be at least 1 ticket"),
  category: z.string().trim().min(1, "Category is required"),
  tags: z.array(z.string().trim().min(1)).optional(),
});

export const createEventSchema = eventFields.refine(
  (data) => !data.endsAt || data.endsAt > data.startsAt,
  { message: "End date must be after start date", path: ["endsAt"] },
);

export const updateEventSchema = eventFields.partial();

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const listEventsQuerySchema = paginationQuerySchema.extend({
  category: z.string().trim().optional(),
  tag: z.string().trim().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  sortBy: z.enum(["startsAt", "ticketPriceCents"]).default("startsAt"),
  order: z.enum(["asc", "desc"]).default("asc"),
});
