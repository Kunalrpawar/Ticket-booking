import { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from '../../shared/errors/AppError';
import { sendSuccess } from '../../shared/utils/response';
import { ListMyBookingsQuery } from './booking.schema';
import { bookingService } from './booking.service';

export class BookingController {
  book = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const booking = await bookingService.bookTickets(
        req.user.id,
        req.params.id as string,
        req.body.tickets,
      );
      sendSuccess(res, { booking }, 'Tickets booked successfully', 201);
    } catch (err) {
      next(err);
    }
  };

  myBookings = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const result = await bookingService.getMyBookings(
        req.user.id,
        req.query as unknown as ListMyBookingsQuery,
      );
      sendSuccess(res, result, 'Bookings retrieved successfully', 200);
    } catch (err) {
      next(err);
    }
  };

  cancel = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const booking = await bookingService.cancelBooking(req.user.id, req.params.id as string);
      sendSuccess(res, { booking }, 'Booking cancelled successfully', 200);
    } catch (err) {
      next(err);
    }
  };
}

export const bookingController = new BookingController();
