import { Role } from '@prisma/client';
import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { bookingController } from '../bookings/booking.controller';
import { bookTicketsSchema } from '../bookings/booking.schema';
import { eventController } from './event.controller';
import {
  addSeatsSchema,
  createEventSchema,
  eventIdParamSchema,
  listEventsQuerySchema,
  searchEventsQuerySchema,
  updateEventSchema,
} from './event.schema';

export const eventRouter = Router();

eventRouter.get('/', validate({ query: listEventsQuerySchema }), eventController.list);
eventRouter.get('/search', validate({ query: searchEventsQuerySchema }), eventController.search);
eventRouter.get('/:id', validate({ params: eventIdParamSchema }), eventController.getById);

eventRouter.post(
  '/',
  authenticate,
  authorize(Role.ADMIN),
  validate({ body: createEventSchema }),
  eventController.create,
);

eventRouter.put(
  '/:id',
  authenticate,
  authorize(Role.ADMIN),
  validate({ params: eventIdParamSchema, body: updateEventSchema }),
  eventController.update,
);

eventRouter.delete(
  '/:id',
  authenticate,
  authorize(Role.ADMIN),
  validate({ params: eventIdParamSchema }),
  eventController.remove,
);

eventRouter.post(
  '/:id/add-seats',
  authenticate,
  authorize(Role.ADMIN),
  validate({ params: eventIdParamSchema, body: addSeatsSchema }),
  eventController.addSeats,
);

eventRouter.get(
  '/:id/bookings',
  authenticate,
  authorize(Role.ADMIN),
  validate({ params: eventIdParamSchema }),
  eventController.listBookings,
);

eventRouter.post(
  '/:id/book',
  authenticate,
  validate({ params: eventIdParamSchema, body: bookTicketsSchema }),
  bookingController.book,
);
