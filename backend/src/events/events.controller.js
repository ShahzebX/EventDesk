import { parse } from "../utils/validate.js";
import {
  createEventSchema,
  listEventsQuerySchema,
  paginationQuerySchema,
  updateEventSchema,
} from "./events.schema.js";
import * as eventsService from "./events.service.js";

export async function create(req, res) {
  const data = parse(createEventSchema, req.body);
  const event = await eventsService.createEvent(req.user, data);
  res.status(201).json(event);
}

export async function listPublished(req, res) {
  const query = parse(listEventsQuerySchema, req.query);
  res.json(await eventsService.listPublishedEvents(query));
}

export async function listMine(req, res) {
  const query = parse(paginationQuerySchema, req.query);
  res.json(await eventsService.listMyEvents(req.user, query));
}

export async function getById(req, res) {
  res.json(await eventsService.getEventById(req.params.id, req.user));
}

export async function update(req, res) {
  const data = parse(updateEventSchema, req.body);
  res.json(await eventsService.updateEvent(req.user, req.params.id, data));
}

export async function publish(req, res) {
  res.json(await eventsService.publishEvent(req.user, req.params.id));
}

export async function cancel(req, res) {
  res.json(await eventsService.cancelEvent(req.user, req.params.id));
}

export async function remove(req, res) {
  await eventsService.softDeleteEvent(req.user, req.params.id);
  res.status(204).send();
}
