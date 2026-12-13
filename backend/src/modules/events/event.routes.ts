import { Router } from 'express';
import { authenticate, requireAdmin } from '../../middleware/auth';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  addSeatsSchema,
  createEventSchema,
  searchQuerySchema,
  updateEventSchema,
} from './event.schema';
import { EventService } from './event.service';

/** Event endpoints. Reads require a token; writes require an admin token. */
export function createEventRouter(service: EventService): Router {
  const router = Router();

  router.use(authenticate);

  router.get(
    '/',
    asyncHandler(async (_req, res) => {
      res.status(200).json(service.listUpcoming());
    })
  );

  // Registered before dynamic ID routes so "search" is never treated as an ID.
  router.get(
    '/search',
    asyncHandler(async (req, res) => {
      const filters = searchQuerySchema.parse(req.query);
      res.status(200).json(service.search(filters));
    })
  );

  router.post(
    '/',
    requireAdmin,
    asyncHandler(async (req, res) => {
      const input = createEventSchema.parse(req.body);
      res.status(201).json(service.create(input));
    })
  );

  router.put(
    '/:id',
    requireAdmin,
    asyncHandler(async (req, res) => {
      const patch = updateEventSchema.parse(req.body);
      res.status(200).json(service.update(String(req.params.id), patch));
    })
  );

  router.delete(
    '/:id',
    requireAdmin,
    asyncHandler(async (req, res) => {
      service.delete(String(req.params.id));
      res.status(204).send();
    })
  );

  router.post(
    '/:id/add-seats',
    requireAdmin,
    asyncHandler(async (req, res) => {
      const input = addSeatsSchema.parse(req.body);
      res.status(200).json(service.addSeats(String(req.params.id), input));
    })
  );

  return router;
}
