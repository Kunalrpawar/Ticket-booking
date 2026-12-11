import { BookingStatus } from '@prisma/client';
import { prisma } from '../../config/prisma';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../shared/errors/AppError';
import { calculateTotalPrice, formatMoney, toDecimal } from '../../shared/utils/money';
import { serializeEvent, SerializedEvent } from '../events/event.service';
import {
  BookingRepository,
  BookingWithEvent,
  bookingRepository,
} from './booking.repository';
import { ListMyBookingsQuery } from './booking.schema';

export interface SerializedBooking {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  unitPriceAtBooking: string;
  totalPrice: string;
  status: BookingStatus;
  bookedAt: Date;
  cancelledAt: Date | null;
  event: SerializedEvent;
}

export function serializeBooking(booking: BookingWithEvent): SerializedBooking {
  return {
    id: booking.id,
    userId: booking.userId,
    eventId: booking.eventId,
    tickets: booking.tickets,
    unitPriceAtBooking: formatMoney(booking.unitPriceAtBooking),
    totalPrice: formatMoney(booking.totalPrice),
    status: booking.status,
    bookedAt: booking.bookedAt,
    cancelledAt: booking.cancelledAt,
    event: serializeEvent(booking.event),
  };
}

export class BookingService {
  constructor(private readonly bookings: BookingRepository = bookingRepository) {}

  async bookTickets(
    userId: string,
    eventId: string,
    tickets: number,
  ): Promise<SerializedBooking> {
    return prisma.$transaction(async (tx) => {
      const reserved = await this.bookings.reserveSeatsAtomic(eventId, tickets, tx);

      if (!reserved) {
        const evt = await this.bookings.findEventSummary(eventId, tx);
        if (!evt || evt.deletedAt !== null) {
          throw new NotFoundError('EVENT_NOT_FOUND', 'Event not found');
        }
        if (evt.startsAt.getTime() <= Date.now()) {
          throw new BadRequestError(
            'EVENT_ALREADY_STARTED',
            'Cannot book tickets for an event that has already started',
          );
        }
        throw new ConflictError(
          'INSUFFICIENT_SEATS',
          `Only ${evt.availableSeats} seat(s) remaining for this event`,
        );
      }

      const unitPrice = toDecimal(reserved.ticketPrice).toDecimalPlaces(2);
      const totalPrice = calculateTotalPrice(unitPrice, tickets);

      const booking = await this.bookings.createBooking(
        {
          userId,
          eventId,
          tickets,
          unitPriceAtBooking: unitPrice,
          totalPrice,
        },
        tx,
      );

      return serializeBooking(booking);
    });
  }

  async getMyBookings(userId: string, query: ListMyBookingsQuery) {
    const { items, total } = await this.bookings.findByUser(userId, query);
    return {
      items: items.map(serializeBooking),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  }

  async cancelBooking(userId: string, bookingId: string): Promise<SerializedBooking> {
    return prisma.$transaction(async (tx) => {
      const existing = await this.bookings.findBookingWithEvent(bookingId, tx);
      if (!existing) {
        throw new NotFoundError('BOOKING_NOT_FOUND', 'Booking not found');
      }

      if (existing.userId !== userId) {
        throw new ForbiddenError('FORBIDDEN', 'Only the booking owner can cancel this booking');
      }

      if (existing.status === BookingStatus.CANCELLED) {
        throw new BadRequestError(
          'BOOKING_ALREADY_CANCELLED',
          'This booking has already been cancelled',
        );
      }

      if (existing.event.startsAt.getTime() <= Date.now()) {
        throw new BadRequestError(
          'EVENT_ALREADY_STARTED',
          'Cannot cancel a booking after the event has started',
        );
      }

      const transitioned = await this.bookings.markCancelledAtomic(bookingId, userId, tx);
      if (!transitioned) {
        throw new BadRequestError(
          'BOOKING_ALREADY_CANCELLED',
          'This booking has already been cancelled',
        );
      }

      await this.bookings.restoreSeatsAtomic(transitioned.eventId, transitioned.tickets, tx);

      const updated = await this.bookings.findBookingWithEvent(bookingId, tx);
      if (!updated) {
        throw new NotFoundError('BOOKING_NOT_FOUND', 'Booking not found');
      }

      return serializeBooking(updated);
    });
  }
}

export const bookingService = new BookingService();
