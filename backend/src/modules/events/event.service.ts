import { BookingStatus, Event, Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { BadRequestError, ConflictError, NotFoundError } from '../../shared/errors/AppError';
import { formatMoney, toDecimal } from '../../shared/utils/money';
import { EventRepository, eventRepository } from './event.repository';
import {
  AddSeatsInput,
  CreateEventInput,
  ListEventsQuery,
  SearchEventsQuery,
  UpdateEventInput,
} from './event.schema';

export interface SerializedEvent {
  id: string;
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: string;
  startsAt: Date;
  ticketPrice: string;
  totalSeats: number;
  availableSeats: number;
  imageUrl: string | null;
  latitude: number | null;
  longitude: number | null;
  createdAt: Date;
  updatedAt: Date;
}

export function serializeEvent(event: Event): SerializedEvent {
  return {
    id: event.id,
    eventCode: event.eventCode,
    name: event.name,
    description: event.description,
    venue: event.venue,
    category: event.category,
    startsAt: event.startsAt,
    ticketPrice: formatMoney(event.ticketPrice),
    totalSeats: event.totalSeats,
    availableSeats: event.availableSeats,
    imageUrl: event.imageUrl,
    latitude: event.latitude,
    longitude: event.longitude,
    createdAt: event.createdAt,
    updatedAt: event.updatedAt,
  };
}

export class EventService {
  constructor(private readonly events: EventRepository = eventRepository) {}

  async createEvent(input: CreateEventInput): Promise<SerializedEvent> {
    const startsAt = new Date(input.startsAt);
    if (startsAt.getTime() <= Date.now()) {
      throw new BadRequestError('INVALID_EVENT_DATE', 'Event start date must be in the future');
    }

    const existing = await this.events.findByCode(input.eventCode);
    if (existing) {
      throw new ConflictError(
        'DUPLICATE_EVENT_CODE',
        `An event with code "${input.eventCode}" already exists`,
      );
    }

    const created = await this.events.create({
      eventCode: input.eventCode,
      name: input.name,
      description: input.description,
      venue: input.venue,
      category: input.category,
      startsAt,
      ticketPrice: toDecimal(input.ticketPrice).toDecimalPlaces(2),
      totalSeats: input.totalSeats,
      availableSeats: input.totalSeats,
      imageUrl: input.imageUrl,
      latitude: input.latitude,
      longitude: input.longitude,
    });

    return serializeEvent(created);
  }

  async listEvents(query: ListEventsQuery) {
    return this.searchEvents(query);
  }

  async searchEvents(query: SearchEventsQuery) {
    if (
      query.minPrice !== undefined &&
      query.maxPrice !== undefined &&
      query.minPrice > query.maxPrice
    ) {
      throw new BadRequestError(
        'INVALID_PRICE_RANGE',
        'minPrice cannot be greater than maxPrice',
      );
    }

    if (query.startDate && query.endDate && new Date(query.startDate) > new Date(query.endDate)) {
      throw new BadRequestError('INVALID_DATE_RANGE', 'startDate cannot be after endDate');
    }

    const { items, total } = await this.events.search(query);
    return {
      items: items.map(serializeEvent),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  }

  async getEventById(id: string): Promise<SerializedEvent> {
    const event = await this.events.findById(id);
    if (!event) {
      throw new NotFoundError('EVENT_NOT_FOUND', 'Event not found');
    }
    return serializeEvent(event);
  }

  async updateEvent(id: string, input: UpdateEventInput): Promise<SerializedEvent> {
    return prisma.$transaction(async (tx) => {
      const existing = await this.events.findByIdForUpdate(id, tx);
      if (!existing) {
        throw new NotFoundError('EVENT_NOT_FOUND', 'Event not found');
      }

      if (input.eventCode && input.eventCode !== existing.eventCode) {
        const duplicate = await this.events.findByCode(input.eventCode, tx);
        if (duplicate) {
          throw new ConflictError(
            'DUPLICATE_EVENT_CODE',
            `An event with code "${input.eventCode}" already exists`,
          );
        }
      }

      if (input.startsAt) {
        const newDate = new Date(input.startsAt);
        if (newDate.getTime() <= Date.now()) {
          throw new BadRequestError('INVALID_EVENT_DATE', 'Event start date must be in the future');
        }
      }

      const updateData: Prisma.EventUpdateInput = {
        ...(input.eventCode !== undefined ? { eventCode: input.eventCode } : {}),
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.venue !== undefined ? { venue: input.venue } : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.startsAt !== undefined ? { startsAt: new Date(input.startsAt) } : {}),
        ...(input.ticketPrice !== undefined
          ? { ticketPrice: toDecimal(input.ticketPrice).toDecimalPlaces(2) }
          : {}),
        ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl ?? null } : {}),
        ...(input.latitude !== undefined ? { latitude: input.latitude } : {}),
        ...(input.longitude !== undefined ? { longitude: input.longitude } : {}),
      };

      if (input.totalSeats !== undefined) {
        const committedSeats = existing.totalSeats - existing.availableSeats;
        if (input.totalSeats < committedSeats) {
          throw new BadRequestError(
            'INVALID_SEAT_CAPACITY',
            `Total seats (${input.totalSeats}) cannot be less than already booked seats (${committedSeats})`,
          );
        }
        updateData.totalSeats = input.totalSeats;
        updateData.availableSeats = input.totalSeats - committedSeats;
      }

      const updated = await this.events.update(id, updateData, tx);
      return serializeEvent(updated);
    });
  }

  async addSeats(id: string, input: AddSeatsInput): Promise<SerializedEvent> {
    const updated = await this.events.addSeatsAtomic(id, input.additionalSeats);
    if (!updated) {
      throw new NotFoundError('EVENT_NOT_FOUND', 'Event not found');
    }
    return serializeEvent(updated);
  }

  async deleteEvent(id: string): Promise<{ deletedMode: 'HARD' | 'SOFT'; eventId: string }> {
    return prisma.$transaction(async (tx) => {
      const existing = await this.events.findByIdForUpdate(id, tx);
      if (!existing) {
        throw new NotFoundError('EVENT_NOT_FOUND', 'Event not found');
      }

      const counts = await this.events.countBookings(id, tx);
      if (counts.confirmed > 0) {
        throw new ConflictError(
          'EVENT_HAS_ACTIVE_BOOKINGS',
          'Cannot delete an event with active confirmed bookings',
        );
      }

      if (counts.total === 0) {
        await this.events.hardDelete(id, tx);
        return { deletedMode: 'HARD', eventId: id };
      }

      await this.events.softDelete(id, tx);
      return { deletedMode: 'SOFT', eventId: id };
    });
  }

  async getEventBookings(id: string) {
    const event = await this.events.findById(id);
    if (!event) {
      throw new NotFoundError('EVENT_NOT_FOUND', 'Event not found');
    }

    const bookings = await this.events.findBookingsForEvent(id);
    let confirmedTickets = 0;
    let cancelledTickets = 0;
    let revenue = toDecimal(0);

    for (const b of bookings) {
      if (b.status === BookingStatus.CONFIRMED) {
        confirmedTickets += b.tickets;
        revenue = revenue.add(b.totalPrice);
      } else {
        cancelledTickets += b.tickets;
      }
    }

    return {
      event: serializeEvent(event),
      bookings: bookings.map((b) => ({
        id: b.id,
        tickets: b.tickets,
        unitPriceAtBooking: formatMoney(b.unitPriceAtBooking),
        totalPrice: formatMoney(b.totalPrice),
        status: b.status,
        bookedAt: b.bookedAt,
        cancelledAt: b.cancelledAt,
        user: b.user,
      })),
      summary: {
        totalBookings: bookings.length,
        confirmedTickets,
        cancelledTickets,
        revenue: formatMoney(revenue),
      },
    };
  }
}

export const eventService = new EventService();
