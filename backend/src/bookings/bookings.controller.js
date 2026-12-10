import { parse } from "../utils/validate.js";
import {
  createBookingSchema,
  listBookingsQuerySchema,
} from "./bookings.schema.js";
import * as bookingsService from "./bookings.service.js";

export async function create(req, res) {
  const data = parse(createBookingSchema, req.body);
  const booking = await bookingsService.createBooking(req.user, data);
  res.status(201).json(booking);
}

export async function listMine(req, res) {
  const query = parse(listBookingsQuerySchema, req.query);
  res.json(await bookingsService.listMyBookings(req.user, query));
}

export async function getById(req, res) {
  res.json(await bookingsService.getBookingById(req.user, req.params.id));
}

export async function cancel(req, res) {
  res.json(await bookingsService.cancelBooking(req.user, req.params.id));
}
