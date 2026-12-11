import { BookingStatus, Event, Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { SearchEventsQuery } from './event.schema';

export interface EventSearchResult {
  items: Event[];
  total: number;
}

export class EventRepository {
  async findById(id: string, tx?: Prisma.TransactionClient): Promise<Event | null> {
    const client = tx ?? prisma;
    return client.event.findFirst({
      where: { id, deletedAt: null },
    });
  }

  async findByIdForUpdate(id: string, tx: Prisma.TransactionClient): Promise<Event | null> {
    const rows = await tx.$queryRaw<Event[]>`
      SELECT
        id,
        event_code AS "eventCode",
        name,
        description,
        venue,
        category,
        starts_at AS "startsAt",
        ticket_price AS "ticketPrice",
        total_seats AS "totalSeats",
        available_seats AS "availableSeats",
        image_url AS "imageUrl",
        latitude,
        longitude,
        deleted_at AS "deletedAt",
        created_at AS "createdAt",
        updated_at AS "updatedAt"
      FROM "events"
      WHERE "id" = ${id}::uuid AND "deleted_at" IS NULL
      FOR UPDATE
    `;
    return rows[0] ?? null;
  }

  async findByCode(eventCode: string, tx?: Prisma.TransactionClient): Promise<Event | null> {
    const client = tx ?? prisma;
    return client.event.findUnique({ where: { eventCode } });
  }

  async create(
    data: {
      eventCode: string;
      name: string;
      description: string;
      venue: string;
      category: string;
      startsAt: Date;
      ticketPrice: Prisma.Decimal;
      totalSeats: number;
      availableSeats: number;
      imageUrl?: string;
      latitude?: number | null;
      longitude?: number | null;
    },
    tx?: Prisma.TransactionClient,
  ): Promise<Event> {
    const client = tx ?? prisma;
    return client.event.create({ data });
  }

  async update(
    id: string,
    data: Prisma.EventUpdateInput,
    tx?: Prisma.TransactionClient,
  ): Promise<Event> {
    const client = tx ?? prisma;
    return client.event.update({
      where: { id },
      data,
    });
  }

  async addSeatsAtomic(
    id: string,
    additionalSeats: number,
    tx?: Prisma.TransactionClient,
  ): Promise<Event | null> {
    const client = tx ?? prisma;
    const rows = await client.$queryRaw<Event[]>`
      UPDATE "events"
      SET "total_seats" = "total_seats" + ${additionalSeats},
          "available_seats" = "available_seats" + ${additionalSeats},
          "updated_at" = CURRENT_TIMESTAMP
      WHERE "id" = ${id}::uuid
        AND "deleted_at" IS NULL
      RETURNING
        id,
        event_code AS "eventCode",
        name,
        description,
        venue,
        category,
        starts_at AS "startsAt",
        ticket_price AS "ticketPrice",
        total_seats AS "totalSeats",
        available_seats AS "availableSeats",
        image_url AS "imageUrl",
        latitude,
        longitude,
        deleted_at AS "deletedAt",
        created_at AS "createdAt",
        updated_at AS "updatedAt"
    `;
    return rows[0] ?? null;
  }

  async countBookings(
    eventId: string,
    tx?: Prisma.TransactionClient,
  ): Promise<{ total: number; confirmed: number }> {
    const client = tx ?? prisma;
    const [total, confirmed] = await Promise.all([
      client.booking.count({ where: { eventId } }),
      client.booking.count({ where: { eventId, status: BookingStatus.CONFIRMED } }),
    ]);
    return { total, confirmed };
  }

  async hardDelete(id: string, tx?: Prisma.TransactionClient): Promise<void> {
    const client = tx ?? prisma;
    await client.event.delete({ where: { id } });
  }

  async softDelete(id: string, tx?: Prisma.TransactionClient): Promise<void> {
    const client = tx ?? prisma;
    await client.event.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async search(query: SearchEventsQuery): Promise<EventSearchResult> {
    const where: Prisma.EventWhereInput = {
      deletedAt: null,
    };

    if (!query.includePast) {
      where.startsAt = { gt: new Date() };
    }

    if (query.q) {
      where.OR = [
        { name: { contains: query.q, mode: 'insensitive' } },
        { venue: { contains: query.q, mode: 'insensitive' } },
        { category: { contains: query.q, mode: 'insensitive' } },
        { eventCode: { contains: query.q, mode: 'insensitive' } },
      ];
    }

    if (query.name) {
      where.name = { contains: query.name, mode: 'insensitive' };
    }

    if (query.venue) {
      where.venue = { contains: query.venue, mode: 'insensitive' };
    }

    if (query.category) {
      where.category = { equals: query.category, mode: 'insensitive' };
    }

    if (query.startDate || query.endDate) {
      const existingStartsAt =
        where.startsAt && typeof where.startsAt === 'object' ? where.startsAt : {};
      where.startsAt = {
        ...existingStartsAt,
        ...(query.startDate ? { gte: new Date(query.startDate) } : {}),
        ...(query.endDate ? { lte: new Date(query.endDate) } : {}),
      };
    }

    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      where.ticketPrice = {
        ...(query.minPrice !== undefined ? { gte: new Prisma.Decimal(query.minPrice) } : {}),
        ...(query.maxPrice !== undefined ? { lte: new Prisma.Decimal(query.maxPrice) } : {}),
      };
    }

    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      prisma.event.findMany({
        where,
        orderBy: { [query.sortBy]: query.sortOrder },
        skip,
        take: query.limit,
      }),
      prisma.event.count({ where }),
    ]);

    return { items, total };
  }

  async findBookingsForEvent(eventId: string) {
    return prisma.booking.findMany({
      where: { eventId },
      include: {
        user: {
          select: { id: true, name: true, email: true, role: true },
        },
      },
      orderBy: { bookedAt: 'desc' },
    });
  }
}

export const eventRepository = new EventRepository();
