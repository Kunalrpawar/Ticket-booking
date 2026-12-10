import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { BookingStatus } from '@prisma/client';
import { app } from '../../src/app';
import { bookingService, BookingService } from '../../src/modules/bookings/booking.service';
import { BookingRepository } from '../../src/modules/bookings/booking.repository';
import { createTestUser } from '../helpers/authHelper';
import { resetDatabase, testPrisma } from '../helpers/testDb';

describe('Concurrency & Transaction Rollback Safety', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await testPrisma.$disconnect();
  });

  it('prevents overselling when 12 concurrent requests compete for the last 5 seats', async () => {
    const users = await Promise.all(
      Array.from({ length: 12 }, (_, idx) =>
        createTestUser({ name: `User ${idx}`, email: `concurrent${idx}@test.local` }),
      ),
    );

    const event = await testPrisma.event.create({
      data: {
        eventCode: 'EVT-CONC-5',
        name: 'High Demand Flash Sale',
        description: 'Only 5 seats left',
        venue: 'Arena X',
        category: 'Music',
        startsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        ticketPrice: '100.00',
        totalSeats: 5,
        availableSeats: 5,
      },
    });

    const responses = await Promise.all(
      users.map((u) =>
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${u.token}`)
          .send({ tickets: 1 }),
      ),
    );

    const succeeded = responses.filter((r) => r.status === 201);
    const failed = responses.filter((r) => r.status === 409);

    expect(succeeded).toHaveLength(5);
    expect(failed).toHaveLength(7);

    const updatedEvent = await testPrisma.event.findUnique({ where: { id: event.id } });
    expect(updatedEvent!.availableSeats).toBe(0);

    const confirmedBookings = await testPrisma.booking.findMany({
      where: { eventId: event.id, status: BookingStatus.CONFIRMED },
    });
    expect(confirmedBookings).toHaveLength(5);
  });

  it('prevents overselling on concurrent multi-ticket requests (6 x 2 tickets for 5 seats)', async () => {
    const users = await Promise.all(
      Array.from({ length: 6 }, (_, idx) =>
        createTestUser({ name: `Group ${idx}`, email: `group${idx}@test.local` }),
      ),
    );

    const event = await testPrisma.event.create({
      data: {
        eventCode: 'EVT-CONC-MULTI',
        name: 'Group Sale',
        description: '5 seats available',
        venue: 'Hall B',
        category: 'Tech',
        startsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        ticketPrice: '50.00',
        totalSeats: 5,
        availableSeats: 5,
      },
    });

    const responses = await Promise.all(
      users.map((u) =>
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${u.token}`)
          .send({ tickets: 2 }),
      ),
    );

    const succeeded = responses.filter((r) => r.status === 201);
    expect(succeeded).toHaveLength(2);

    const updatedEvent = await testPrisma.event.findUnique({ where: { id: event.id } });
    expect(updatedEvent!.availableSeats).toBe(1);
  });

  it('restores seats exactly once when 5 concurrent cancel requests hit the same booking', async () => {
    const { user, token } = await createTestUser({
      name: 'Double Canceller',
      email: 'canceller@test.local',
    });

    const event = await testPrisma.event.create({
      data: {
        eventCode: 'EVT-CONC-CANCEL',
        name: 'Concurrent Cancel Event',
        description: 'Test',
        venue: 'Venue',
        category: 'Tech',
        startsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        ticketPrice: '60.00',
        totalSeats: 10,
        availableSeats: 10,
      },
    });

    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 4 });
    expect(bookRes.status).toBe(201);
    const bookingId = bookRes.body.data.booking.id;

    const cancelResponses = await Promise.all(
      Array.from({ length: 5 }, () =>
        request(app)
          .post(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', `Bearer ${token}`),
      ),
    );

    const succeeded = cancelResponses.filter((r) => r.status === 200);
    const failed = cancelResponses.filter((r) => r.status === 400);

    expect(succeeded).toHaveLength(1);
    expect(failed).toHaveLength(4);

    const updatedEvent = await testPrisma.event.findUnique({ where: { id: event.id } });
    expect(updatedEvent!.availableSeats).toBe(10);

    const booking = await testPrisma.booking.findUnique({ where: { id: bookingId } });
    expect(booking!.userId).toBe(user.id);
    expect(booking!.status).toBe(BookingStatus.CANCELLED);
  });

  it('rolls back seat deduction if booking insertion fails inside transaction', async () => {
    const { user } = await createTestUser({ name: 'Rollback User', email: 'rollback1@test.local' });
    const event = await testPrisma.event.create({
      data: {
        eventCode: 'EVT-RB-BOOK',
        name: 'Rollback Event',
        description: 'Test',
        venue: 'Venue',
        category: 'Tech',
        startsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        ticketPrice: '30.00',
        totalSeats: 10,
        availableSeats: 10,
      },
    });

    const realRepo = new BookingRepository();
    const failingRepo = Object.create(realRepo) as BookingRepository;
    failingRepo.createBooking = async () => {
      throw new Error('Simulated DB write failure during booking creation');
    };

    const faultyService = new BookingService(failingRepo);

    await expect(faultyService.bookTickets(user.id, event.id, 3)).rejects.toThrow(
      'Simulated DB write failure',
    );

    const evtAfter = await testPrisma.event.findUnique({ where: { id: event.id } });
    expect(evtAfter!.availableSeats).toBe(10);
  });

  it('rolls back booking cancellation status if seat restoration fails inside transaction', async () => {
    const { user } = await createTestUser({
      name: 'Rollback Canceller',
      email: 'rollback2@test.local',
    });
    const event = await testPrisma.event.create({
      data: {
        eventCode: 'EVT-RB-CANCEL',
        name: 'Rollback Cancel Event',
        description: 'Test',
        venue: 'Venue',
        category: 'Tech',
        startsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        ticketPrice: '30.00',
        totalSeats: 10,
        availableSeats: 10,
      },
    });

    const created = await bookingService.bookTickets(user.id, event.id, 2);

    const realRepo = new BookingRepository();
    const failingRepo = Object.create(realRepo) as BookingRepository;
    failingRepo.restoreSeatsAtomic = async () => {
      throw new Error('Simulated DB failure during seat restoration');
    };

    const faultyService = new BookingService(failingRepo);

    await expect(faultyService.cancelBooking(user.id, created.id)).rejects.toThrow(
      'Simulated DB failure during seat restoration',
    );

    const bookingAfter = await testPrisma.booking.findUnique({ where: { id: created.id } });
    expect(bookingAfter!.status).toBe(BookingStatus.CONFIRMED);
    expect(bookingAfter!.cancelledAt).toBeNull();
  });
});
