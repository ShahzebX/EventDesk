import { parse } from "../utils/validate.js";
import {
  createReplySchema,
  createReviewSchema,
  listReviewsQuerySchema,
  updateReviewSchema,
} from "./reviews.schema.js";
import * as reviewsService from "./reviews.service.js";

export async function listByEvent(req, res) {
  const query = parse(listReviewsQuerySchema, req.query);
  res.json(await reviewsService.listEventReviews(req.params.eventId, query));
}

export async function create(req, res) {
  const data = parse(createReviewSchema, req.body);
  const review = await reviewsService.createReview(req.user, data);
  res.status(201).json(review);
}

export async function reply(req, res) {
  const data = parse(createReplySchema, req.body);
  const created = await reviewsService.replyToReview(
    req.user,
    req.params.id,
    data,
  );
  res.status(201).json(created);
}

export async function update(req, res) {
  const data = parse(updateReviewSchema, req.body);
  res.json(await reviewsService.updateReview(req.user, req.params.id, data));
}

export async function remove(req, res) {
  await reviewsService.softDeleteReview(req.user, req.params.id);
  res.status(204).send();
}
