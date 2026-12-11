import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { BookingStatus, Role } from '@prisma/client';
import { app } from '../../src/app';
import { createTestUser } from '../helpers/authHelper';
import { resetDatabase, testPrisma } from '../helpers/testDb';

function futureIso(daysFromNow: number): string {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();
}

function pastIso(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}

describe('Event Management & Search API', () => {
  let adminToken: string;
  let userToken: string;
  let regularUserId: string;

  beforeEach(async () => {
    await resetDatabase();
    const admin = await createTestUser({
      name: 'Admin User',
      email: 'admin@test.local',
      role: Role.ADMIN,
    });
    const user = await createTestUser({
      name: 'Normal User',
      email: 'user@test.local',
      role: Role.USER,
    });
    adminToken = admin.token;
    userToken = user.token;
    regularUserId = user.user.id;
  });

  afterAll(async () => {
    await testPrisma.$disconnect();
  });

  describe('POST /api/events', () => {
    it('allows admin to create an event and initializes availableSeats to totalSeats', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-2027-SYS',
          name: 'Systems Summit',
          description: 'Deep dive into distributed systems',
          venue: 'Grand Hall SF',
          category: 'Technology',
          startsAt: futureIso(10),
          ticketPrice: 129.99,
          totalSeats: 100,
          latitude: 37.7836,
          longitude: -122.4041,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.event).toMatchObject({
        eventCode: 'EVT-2027-SYS',
        name: 'Systems Summit',
        totalSeats: 100,
        availableSeats: 100,
        ticketPrice: '129.99',
        latitude: 37.7836,
        longitude: -122.4041,
      });
    });

    it('requires latitude and longitude to be supplied together', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-ONE-COORD',
          name: 'Incomplete Location',
          description: 'Coordinates must come as a pair',
          venue: 'Grand Hall',
          category: 'Music',
          startsAt: futureIso(10),
          ticketPrice: 50,
          totalSeats: 30,
          latitude: 40.7,
        });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('rejects coordinates outside geographic bounds', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-OUT-COORD',
          name: 'Invalid Location',
          description: 'Coordinates must be within the world',
          venue: 'Grand Hall',
          category: 'Music',
          startsAt: futureIso(10),
          ticketPrice: 50,
          totalSeats: 30,
          latitude: 91,
          longitude: 0,
        });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('rejects duplicate event code with 409', async () => {
      const payload = {
        eventCode: 'EVT-DUP-01',
        name: 'Event One',
        description: 'First event',
        venue: 'Hall A',
        category: 'Music',
        startsAt: futureIso(5),
        ticketPrice: 50,
        totalSeats: 50,
      };
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...payload, name: 'Event Two' });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('DUPLICATE_EVENT_CODE');
    });

    it('rejects past event date with 400', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-PAST',
          name: 'Past Event',
          description: 'Invalid date',
          venue: 'Hall A',
          category: 'Music',
          startsAt: pastIso(2),
          ticketPrice: 40,
          totalSeats: 20,
        });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('INVALID_EVENT_DATE');
    });

    it('rejects negative ticket price with 400', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-NEG-PRICE',
          name: 'Neg Price',
          description: 'Desc',
          venue: 'Hall A',
          category: 'Music',
          startsAt: futureIso(5),
          ticketPrice: -10,
          totalSeats: 20,
        });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('rejects negative or zero seats with 400', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-NEG-SEATS',
          name: 'Neg Seats',
          description: 'Desc',
          venue: 'Hall A',
          category: 'Music',
          startsAt: futureIso(5),
          ticketPrice: 10,
          totalSeats: -5,
        });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('PUT /api/events/:id & POST /api/events/:id/add-seats', () => {
    it('updates event details and rejects duplicate code or invalid seat reduction', async () => {
      const evt1 = await testPrisma.event.create({
        data: {
          eventCode: 'EVT-U1',
          name: 'Original Name',
          description: 'Original Desc',
          venue: 'Venue 1',
          category: 'Tech',
          startsAt: new Date(futureIso(10)),
          ticketPrice: '50.00',
          totalSeats: 20,
          availableSeats: 12, // 8 seats committed
        },
      });
      await testPrisma.event.create({
        data: {
          eventCode: 'EVT-U2',
          name: 'Other Event',
          description: 'Desc',
          venue: 'Venue 2',
          category: 'Tech',
          startsAt: new Date(futureIso(12)),
          ticketPrice: '60.00',
          totalSeats: 30,
          availableSeats: 30,
        },
      });

      const okRes = await request(app)
        .put(`/api/events/${evt1.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Updated Name', totalSeats: 25 });

      expect(okRes.status).toBe(200);
      expect(okRes.body.data.event.name).toBe('Updated Name');
      expect(okRes.body.data.event.totalSeats).toBe(25);
      expect(okRes.body.data.event.availableSeats).toBe(17);

      const locationRes = await request(app)
        .put(`/api/events/${evt1.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ latitude: 40.7128, longitude: -74.006 });
      expect(locationRes.status).toBe(200);
      expect(locationRes.body.data.event).toMatchObject({
        latitude: 40.7128,
        longitude: -74.006,
      });

      const partialLocationRes = await request(app)
        .put(`/api/events/${evt1.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ latitude: 40.7128 });
      expect(partialLocationRes.status).toBe(400);

      const dupCodeRes = await request(app)
        .put(`/api/events/${evt1.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'EVT-U2' });
      expect(dupCodeRes.status).toBe(409);

      const invalidSeatsRes = await request(app)
        .put(`/api/events/${evt1.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ totalSeats: 5 }); // less than 8 committed seats
      expect(invalidSeatsRes.status).toBe(400);
      expect(invalidSeatsRes.body.error.code).toBe('INVALID_SEAT_CAPACITY');
    });

    it('rejects unauthorized update with 403', async () => {
      const evt = await testPrisma.event.create({
        data: {
          eventCode: 'EVT-RBAC-1',
          name: 'RBAC Event',
          description: 'Desc',
          venue: 'Hall',
          category: 'Tech',
          startsAt: new Date(futureIso(5)),
          ticketPrice: '20.00',
          totalSeats: 10,
          availableSeats: 10,
        },
      });

      const res = await request(app)
        .put(`/api/events/${evt.id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Hacked Name' });

      expect(res.status).toBe(403);
    });

    it('allows admin to add seats atomically', async () => {
      const evt = await testPrisma.event.create({
        data: {
          eventCode: 'EVT-ADD-1',
          name: 'Expandable Event',
          description: 'Desc',
          venue: 'Arena',
          category: 'Music',
          startsAt: new Date(futureIso(7)),
          ticketPrice: '75.00',
          totalSeats: 50,
          availableSeats: 10,
        },
      });

      const res = await request(app)
        .post(`/api/events/${evt.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ additionalSeats: 25 });

      expect(res.status).toBe(200);
      expect(res.body.data.event.totalSeats).toBe(75);
      expect(res.body.data.event.availableSeats).toBe(35);
    });
  });

  describe('DELETE /api/events/:id (Deletion Policy)', () => {
    it('rejects unauthorized deletion with 403', async () => {
      const evt = await testPrisma.event.create({
        data: {
          eventCode: 'EVT-DEL-RBAC',
          name: 'Event',
          description: 'Desc',
          venue: 'Hall',
          category: 'Art',
          startsAt: new Date(futureIso(5)),
          ticketPrice: '25.00',
          totalSeats: 10,
          availableSeats: 10,
        },
      });

      const res = await request(app)
        .delete(`/api/events/${evt.id}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(403);
    });

    it('hard deletes event with zero bookings', async () => {
      const evt = await testPrisma.event.create({
        data: {
          eventCode: 'EVT-DEL-HARD',
          name: 'Empty Event',
          description: 'Desc',
          venue: 'Hall',
          category: 'Art',
          startsAt: new Date(futureIso(5)),
          ticketPrice: '25.00',
          totalSeats: 10,
          availableSeats: 10,
        },
      });

      const res = await request(app)
        .delete(`/api/events/${evt.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.deletedMode).toBe('HARD');

      const inDb = await testPrisma.event.findUnique({ where: { id: evt.id } });
      expect(inDb).toBeNull();
    });

    it('rejects deletion of event with active CONFIRMED bookings (409)', async () => {
      const evt = await testPrisma.event.create({
        data: {
          eventCode: 'EVT-DEL-ACTIVE',
          name: 'Active Event',
          description: 'Desc',
          venue: 'Hall',
          category: 'Art',
          startsAt: new Date(futureIso(5)),
          ticketPrice: '25.00',
          totalSeats: 10,
          availableSeats: 8,
        },
      });
      await testPrisma.booking.create({
        data: {
          userId: regularUserId,
          eventId: evt.id,
          tickets: 2,
          unitPriceAtBooking: '25.00',
          totalPrice: '50.00',
          status: BookingStatus.CONFIRMED,
        },
      });

      const res = await request(app)
        .delete(`/api/events/${evt.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EVENT_HAS_ACTIVE_BOOKINGS');
    });

    it('soft deletes event with only cancelled bookings to preserve booking history', async () => {
      const evt = await testPrisma.event.create({
        data: {
          eventCode: 'EVT-DEL-SOFT',
          name: 'Cancelled Bookings Event',
          description: 'Desc',
          venue: 'Hall',
          category: 'Art',
          startsAt: new Date(futureIso(5)),
          ticketPrice: '25.00',
          totalSeats: 10,
          availableSeats: 10,
        },
      });
      await testPrisma.booking.create({
        data: {
          userId: regularUserId,
          eventId: evt.id,
          tickets: 2,
          unitPriceAtBooking: '25.00',
          totalPrice: '50.00',
          status: BookingStatus.CANCELLED,
          cancelledAt: new Date(),
        },
      });

      const res = await request(app)
        .delete(`/api/events/${evt.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.deletedMode).toBe('SOFT');

      const inDb = await testPrisma.event.findUnique({ where: { id: evt.id } });
      expect(inDb).not.toBeNull();
      expect(inDb!.deletedAt).not.toBeNull();
    });
  });

  describe('GET /api/events & GET /api/events/search', () => {
    beforeEach(async () => {
      await testPrisma.event.createMany({
        data: [
          {
            eventCode: 'EVT-S1',
            name: 'AI Architecture Conference',
            description: 'ML systems',
            venue: 'Moscone Center, San Francisco',
            category: 'Technology',
            startsAt: new Date(futureIso(5)),
            ticketPrice: '150.00',
            totalSeats: 100,
            availableSeats: 100,
          },
          {
            eventCode: 'EVT-S2',
            name: 'Indie Jazz Night',
            description: 'Live quartet',
            venue: 'Blue Note, New York',
            category: 'Music',
            startsAt: new Date(futureIso(15)),
            ticketPrice: '45.00',
            totalSeats: 50,
            availableSeats: 50,
          },
          {
            eventCode: 'EVT-S3',
            name: 'Design Systems Workshop',
            description: 'UI craft',
            venue: 'Design Hub, Seattle',
            category: 'Design',
            startsAt: new Date(futureIso(25)),
            ticketPrice: '90.00',
            totalSeats: 40,
            availableSeats: 40,
          },
          {
            eventCode: 'EVT-PAST-1',
            name: 'Past Event Hidden',
            description: 'Already happened',
            venue: 'Old Hall',
            category: 'Technology',
            startsAt: new Date(pastIso(3)),
            ticketPrice: '20.00',
            totalSeats: 40,
            availableSeats: 40,
          },
        ],
      });
    });

    it('lists only upcoming events by default with pagination', async () => {
      const res = await request(app).get('/api/events?page=1&limit=2');
      expect(res.status).toBe(200);
      expect(res.body.data.items).toHaveLength(2);
      expect(res.body.data.pagination).toEqual({
        page: 1,
        limit: 2,
        total: 3,
        totalPages: 2,
      });
      const names = res.body.data.items.map((e: { name: string }) => e.name);
      expect(names).not.toContain('Past Event Hidden');
    });

    it('filters by name, category, venue, date range, and price range', async () => {
      const byName = await request(app).get('/api/events/search?name=Jazz');
      expect(byName.status).toBe(200);
      expect(byName.body.data.items).toHaveLength(1);
      expect(byName.body.data.items[0].eventCode).toBe('EVT-S2');

      const byCat = await request(app).get('/api/events/search?category=Technology');
      expect(byCat.status).toBe(200);
      expect(byCat.body.data.items).toHaveLength(1);
      expect(byCat.body.data.items[0].eventCode).toBe('EVT-S1');

      const byVenue = await request(app).get('/api/events/search?venue=Seattle');
      expect(byVenue.status).toBe(200);
      expect(byVenue.body.data.items).toHaveLength(1);
      expect(byVenue.body.data.items[0].eventCode).toBe('EVT-S3');

      const byPrice = await request(app).get('/api/events/search?minPrice=40&maxPrice=100');
      expect(byPrice.status).toBe(200);
      expect(byPrice.body.data.items).toHaveLength(2);

      const byDate = await request(app).get(
        `/api/events/search?startDate=${encodeURIComponent(futureIso(10))}&endDate=${encodeURIComponent(futureIso(20))}`,
      );
      expect(byDate.status).toBe(200);
      expect(byDate.body.data.items).toHaveLength(1);
      expect(byDate.body.data.items[0].eventCode).toBe('EVT-S2');
    });
  });
});
