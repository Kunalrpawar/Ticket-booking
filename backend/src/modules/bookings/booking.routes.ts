import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { bookingController } from './booking.controller';
import { bookingIdParamSchema, listMyBookingsQuerySchema } from './booking.schema';

export const bookingRouter = Router();

bookingRouter.get(
  '/me',
  authenticate,
  validate({ query: listMyBookingsQuerySchema }),
  bookingController.myBookings,
);

bookingRouter.post(
  '/:id/cancel',
  authenticate,
  validate({ params: bookingIdParamSchema }),
  bookingController.cancel,
);
