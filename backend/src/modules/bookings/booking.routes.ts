import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { asyncHandler } from '../../utils/asyncHandler';
import { bookTicketsSchema } from './booking.schema';
import { BookingService } from './booking.service';

/**
 * Booking creation nested under the event resource.
 * Mounted at `/api/events` alongside the event router.
 */
export function createEventBookingRouter(service: BookingService): Router {
  const router = Router();

  router.post(
    '/:id/book',
    authenticate,
    asyncHandler(async (req, res) => {
      const input = bookTicketsSchema.parse(req.body);
      res.status(201).json(service.book(req.user!.id, String(req.params.id), input));
    })
  );

  return router;
}

/** Booking management endpoints mounted at `/api/bookings`. */
export function createBookingRouter(service: BookingService): Router {
  const router = Router();

  router.use(authenticate);

  router.get(
    '/me',
    asyncHandler(async (req, res) => {
      res.status(200).json(service.listForUser(req.user!.id));
    })
  );

  router.post(
    '/:id/cancel',
    asyncHandler(async (req, res) => {
      res.status(200).json(service.cancel(req.user!.id, String(req.params.id)));
    })
  );

  return router;
}
