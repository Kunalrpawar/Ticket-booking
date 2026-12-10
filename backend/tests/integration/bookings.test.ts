import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { BookingStatus, Role } from '@prisma/client';
import { app } from '../../src/app';
import { createTestUser } from '../helpers/authHelper';
import { resetDatabase, testPrisma } from '../helpers/testDb';

function futureDate(daysFromNow: number): Date {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
}

function pastDate(hoursAgo: number): Date {
  return new Date(Date.now() - hoursAgo * 60 * 60 * 1000);
}

describe('Booking & Cancellation API', () => {
  let userToken: string;
  let userId: string;
  let otherUserToken: string;
  let adminToken: string;

  beforeEach(async () => {
    await resetDatabase();
    const u1 = await createTestUser({ name: 'Buyer One', email: 'buyer1@test.local' });
    const u2 = await createTestUser({ name: 'Buyer Two', email: 'buyer2@test.local' });
    const admin = await createTestUser({
      name: 'Admin',
      email: 'admin@test.local',
      role: Role.ADMIN,
    });
    userToken = u1.token;
    userId = u1.user.id;
    otherUserToken = u2.token;
    adminToken = admin.token;
  });

  afterAll(async () => {
    await testPrisma.$disconnect();
  });

  async function seedEvent(overrides?: Partial<{ totalSeats: number; availableSeats: number; startsAt: Date; ticketPrice: string }>) {
    return testPrisma.event.create({
      data: {
        eventCode: `EVT-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
        name: 'Concurrency Rock Show',
        description: 'Live concert',
        venue: 'Main Arena',
        category: 'Music',
        startsAt: overrides?.startsAt ?? futureDate(7),
        ticketPrice: overrides?.ticketPrice ?? '49.99',
        totalSeats: overrides?.totalSeats ?? 10,
        availableSeats: overrides?.availableSeats ?? 10,
      },
    });
  }

  describe('POST /api/events/:id/book', () => {
    it('books one ticket and decrements availableSeats', async () => {
      const evt = await seedEvent({ totalSeats: 10, availableSeats: 10, ticketPrice: '49.99' });

      const res = await request(app)
        .post(`/api/events/${evt.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.booking).toMatchObject({
        tickets: 1,
        unitPriceAtBooking: '49.99',
        totalPrice: '49.99',
        status: BookingStatus.CONFIRMED,
      });

      const updated = await testPrisma.event.findUnique({ where: { id: evt.id } });
      expect(updated!.availableSeats).toBe(9);
    });

    it('books multiple tickets with Decimal-safe totalPrice and preserves price snapshot after event price changes', async () => {
      const evt = await seedEvent({ totalSeats: 10, availableSeats: 10, ticketPrice: '49.99' });

      const res = await request(app)
        .post(`/api/events/${evt.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body.data.booking.unitPriceAtBooking).toBe('49.99');
      expect(res.body.data.booking.totalPrice).toBe('149.97');

      await request(app)
        .put(`/api/events/${evt.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 99.0 });

      const historyRes = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);

      expect(historyRes.status).toBe(200);
      expect(historyRes.body.data.items[0].unitPriceAtBooking).toBe('49.99');
      expect(historyRes.body.data.items[0].totalPrice).toBe('149.97');
    });

    it('allows booking the exact last available seats down to zero', async () => {
      const evt = await seedEvent({ totalSeats: 5, availableSeats: 2 });

      const res = await request(app)
        .post(`/api/events/${evt.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      expect(res.status).toBe(201);
      const updated = await testPrisma.event.findUnique({ where: { id: evt.id } });
      expect(updated!.availableSeats).toBe(0);
    });

    it('rejects zero, negative, and decimal ticket quantities with 400', async () => {
      const evt = await seedEvent();

      for (const bad of [0, -2, 1.5]) {
        const res = await request(app)
          .post(`/api/events/${evt.id}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: bad });
        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
      }

      const unchanged = await testPrisma.event.findUnique({ where: { id: evt.id } });
      expect(unchanged!.availableSeats).toBe(10);
    });

    it('rejects booking when seats are insufficient without modifying seat availability', async () => {
      const evt = await seedEvent({ totalSeats: 10, availableSeats: 2 });

      const res = await request(app)
        .post(`/api/events/${evt.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('INSUFFICIENT_SEATS');

      const unchanged = await testPrisma.event.findUnique({ where: { id: evt.id } });
      expect(unchanged!.availableSeats).toBe(2);
    });

    it('rejects booking a past event with 400', async () => {
      const evt = await seedEvent({ startsAt: pastDate(2) });

      const res = await request(app)
        .post(`/api/events/${evt.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('EVENT_ALREADY_STARTED');
    });

    it('rejects booking a nonexistent event with 404', async () => {
      const res = await request(app)
        .post('/api/events/00000000-0000-4000-8000-000000000000/book')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('EVENT_NOT_FOUND');
    });

    it('rejects unauthenticated booking with 401', async () => {
      const evt = await seedEvent();
      const res = await request(app).post(`/api/events/${evt.id}/book`).send({ tickets: 1 });
      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/bookings/me & POST /api/bookings/:id/cancel', () => {
    it('cancels an eligible booking and restores seats', async () => {
      const evt = await seedEvent({ totalSeats: 10, availableSeats: 10 });

      const bookRes = await request(app)
        .post(`/api/events/${evt.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 4 });
      const bookingId = bookRes.body.data.booking.id;

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.data.booking.status).toBe(BookingStatus.CANCELLED);
      expect(cancelRes.body.data.booking.cancelledAt).not.toBeNull();

      const updatedEvt = await testPrisma.event.findUnique({ where: { id: evt.id } });
      expect(updatedEvt!.availableSeats).toBe(10);
    });

    it('prevents another user and even an admin from cancelling a booking they do not own (403)', async () => {
      const evt = await seedEvent({ totalSeats: 10, availableSeats: 10 });
      const bookRes = await request(app)
        .post(`/api/events/${evt.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });
      const bookingId = bookRes.body.data.booking.id;

      const otherRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${otherUserToken}`);
      expect(otherRes.status).toBe(403);

      const adminRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminRes.status).toBe(403);
    });

    it('prevents double cancellation with 400 and restores seats only once', async () => {
      const evt = await seedEvent({ totalSeats: 10, availableSeats: 10 });
      const bookRes = await request(app)
        .post(`/api/events/${evt.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 });
      const bookingId = bookRes.body.data.booking.id;

      const first = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(first.status).toBe(200);

      const second = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(second.status).toBe(400);
      expect(second.body.error.code).toBe('BOOKING_ALREADY_CANCELLED');

      const updatedEvt = await testPrisma.event.findUnique({ where: { id: evt.id } });
      expect(updatedEvt!.availableSeats).toBe(10);
    });

    it('rejects cancellation after the event has started (400)', async () => {
      const pastEvt = await seedEvent({
        startsAt: pastDate(1),
        totalSeats: 10,
        availableSeats: 8,
      });
      const booking = await testPrisma.booking.create({
        data: {
          userId,
          eventId: pastEvt.id,
          tickets: 2,
          unitPriceAtBooking: '49.99',
          totalPrice: '99.98',
          status: BookingStatus.CONFIRMED,
        },
      });

      const res = await request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('EVENT_ALREADY_STARTED');
    });

    it('returns 404 when cancelling a nonexistent booking', async () => {
      const res = await request(app)
        .post('/api/bookings/00000000-0000-4000-8000-000000000000/cancel')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('BOOKING_NOT_FOUND');
    });
  });
});
