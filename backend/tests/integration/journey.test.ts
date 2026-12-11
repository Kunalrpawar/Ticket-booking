import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { Role } from '@prisma/client';
import { app } from '../../src/app';
import { createTestUser } from '../helpers/authHelper';
import { resetDatabase, testPrisma } from '../helpers/testDb';

describe('Full API User & Admin Journey', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await testPrisma.$disconnect();
  });

  it('executes complete admin creation, user registration, login, discovery, booking, history, and cancellation flow', async () => {
    const { token: adminToken } = await createTestUser({
      name: 'Journey Admin',
      email: 'jadmin@test.local',
      role: Role.ADMIN,
    });

    const createEvtRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'EVT-JOURNEY-1',
        name: 'Distributed Systems Live',
        description: 'End-to-end architecture deep dive',
        venue: 'Convention Center',
        category: 'Technology',
        startsAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
        ticketPrice: 85.5,
        totalSeats: 20,
      });
    expect(createEvtRes.status).toBe(201);
    const eventId = createEvtRes.body.data.event.id;

    const updateEvtRes = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ venue: 'Convention Center Hall B' });
    expect(updateEvtRes.status).toBe(200);
    expect(updateEvtRes.body.data.event.venue).toBe('Convention Center Hall B');

    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Journey Buyer',
      email: 'jbuyer@test.local',
      password: 'Password123!',
    });
    expect(regRes.status).toBe(201);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'jbuyer@test.local',
      password: 'Password123!',
    });
    expect(loginRes.status).toBe(200);
    const buyerToken = loginRes.body.data.token;

    const searchRes = await request(app).get('/api/events/search?q=Distributed');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data.items).toHaveLength(1);

    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ tickets: 3 });
    expect(bookRes.status).toBe(201);
    expect(bookRes.body.data.booking.totalPrice).toBe('256.50');
    const bookingId = bookRes.body.data.booking.id;

    const myBookingsRes = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${buyerToken}`);
    expect(myBookingsRes.status).toBe(200);
    expect(myBookingsRes.body.data.items).toHaveLength(1);
    expect(myBookingsRes.body.data.items[0].status).toBe('CONFIRMED');

    const cancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${buyerToken}`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.booking.status).toBe('CANCELLED');

    const afterEvtRes = await request(app).get(`/api/events/${eventId}`);
    expect(afterEvtRes.body.data.event.availableSeats).toBe(20);
  });
});
