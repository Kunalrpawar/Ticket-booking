import { Booking, BookingStatus, Event, Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { ListMyBookingsQuery } from './booking.schema';

export interface ReservedEventRow {
  id: string;
  ticketPrice: Prisma.Decimal;
  availableSeats: number;
  startsAt: Date;
}

export interface TransitionedBookingRow {
  id: string;
  eventId: string;
  tickets: number;
}

export type BookingWithEvent = Booking & { event: Event };

export class BookingRepository {
  async reserveSeatsAtomic(
    eventId: string,
    tickets: number,
    tx: Prisma.TransactionClient,
  ): Promise<ReservedEventRow | null> {
    const rows = await tx.$queryRaw<ReservedEventRow[]>`
      UPDATE "events"
      SET "available_seats" = "available_seats" - ${tickets},
          "updated_at" = CURRENT_TIMESTAMP
      WHERE "id" = ${eventId}::uuid
        AND "deleted_at" IS NULL
        AND "available_seats" >= ${tickets}
        AND "starts_at" > CURRENT_TIMESTAMP
      RETURNING
        "id",
        "ticket_price" AS "ticketPrice",
        "available_seats" AS "availableSeats",
        "starts_at" AS "startsAt"
    `;
    return rows[0] ?? null;
  }

  async findEventSummary(
    eventId: string,
    tx: Prisma.TransactionClient,
  ): Promise<{ id: string; startsAt: Date; availableSeats: number; deletedAt: Date | null } | null> {
    return tx.event.findUnique({
      where: { id: eventId },
      select: { id: true, startsAt: true, availableSeats: true, deletedAt: true },
    });
  }

  async createBooking(
    data: {
      userId: string;
      eventId: string;
      tickets: number;
      unitPriceAtBooking: Prisma.Decimal;
      totalPrice: Prisma.Decimal;
    },
    tx: Prisma.TransactionClient,
  ): Promise<BookingWithEvent> {
    return tx.booking.create({
      data: {
        userId: data.userId,
        eventId: data.eventId,
        tickets: data.tickets,
        unitPriceAtBooking: data.unitPriceAtBooking,
        totalPrice: data.totalPrice,
        status: BookingStatus.CONFIRMED,
      },
      include: { event: true },
    });
  }

  async findBookingWithEvent(
    bookingId: string,
    tx?: Prisma.TransactionClient,
  ): Promise<BookingWithEvent | null> {
    const client = tx ?? prisma;
    return client.booking.findUnique({
      where: { id: bookingId },
      include: { event: true },
    });
  }

  async markCancelledAtomic(
    bookingId: string,
    userId: string,
    tx: Prisma.TransactionClient,
  ): Promise<TransitionedBookingRow | null> {
    const rows = await tx.$queryRaw<TransitionedBookingRow[]>`
      UPDATE "bookings"
      SET "status" = 'CANCELLED'::"BookingStatus",
          "cancelled_at" = CURRENT_TIMESTAMP,
          "updated_at" = CURRENT_TIMESTAMP
      WHERE "id" = ${bookingId}::uuid
        AND "user_id" = ${userId}::uuid
        AND "status" = 'CONFIRMED'::"BookingStatus"
      RETURNING
        "id",
        "event_id" AS "eventId",
        "tickets"
    `;
    return rows[0] ?? null;
  }

  async restoreSeatsAtomic(
    eventId: string,
    tickets: number,
    tx: Prisma.TransactionClient,
  ): Promise<void> {
    await tx.$executeRaw`
      UPDATE "events"
      SET "available_seats" = LEAST("total_seats", "available_seats" + ${tickets}),
          "updated_at" = CURRENT_TIMESTAMP
      WHERE "id" = ${eventId}::uuid
    `;
  }

  async findByUser(userId: string, query: ListMyBookingsQuery) {
    const where: Prisma.BookingWhereInput = { userId };
    if (query.status) {
      where.status = query.status;
    }
    if (query.timeframe === 'upcoming') {
      where.event = { startsAt: { gt: new Date() } };
    } else if (query.timeframe === 'past') {
      where.event = { startsAt: { lte: new Date() } };
    }

    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      prisma.booking.findMany({
        where,
        include: { event: true },
        orderBy: { bookedAt: 'desc' },
        skip,
        take: query.limit,
      }),
      prisma.booking.count({ where }),
    ]);

    return { items, total };
  }
}

export const bookingRepository = new BookingRepository();
