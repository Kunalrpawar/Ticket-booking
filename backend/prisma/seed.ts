import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const prisma = new PrismaClient();

async function main() {
  const adminName = process.env.ADMIN_NAME ?? 'Platform Admin';
  const adminEmail = (process.env.ADMIN_EMAIL ?? 'admin@eventpulse.local').toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD ?? 'AdminPassword123!';

  const passwordHash = await bcrypt.hash(adminPassword, 12);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      name: adminName,
      passwordHash,
      role: Role.ADMIN,
    },
    create: {
      name: adminName,
      email: adminEmail,
      passwordHash,
      role: Role.ADMIN,
    },
  });

  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  const sampleEvents = [
    {
      eventCode: 'EVT-CONF-2027-01',
      name: 'Global Systems Engineering Summit',
      description:
        'A two-day deep dive into distributed systems, database internals, and resilient cloud architecture with principal engineers.',
      venue: 'Moscone West, San Francisco',
      category: 'Technology',
      startsAt: new Date(now + 14 * dayMs),
      ticketPrice: '149.00',
      totalSeats: 120,
      availableSeats: 120,
      latitude: 37.7836,
      longitude: -122.4041,
      imageUrl:
        'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80',
    },
    {
      eventCode: 'EVT-MUS-2027-02',
      name: 'Midnight Neon Synthwave Live',
      description:
        'An immersive audiovisual concert featuring analog synthesizers, synchronized laser choreography, and ambient soundscapes.',
      venue: 'The Anthem, Washington DC',
      category: 'Music',
      startsAt: new Date(now + 21 * dayMs),
      ticketPrice: '79.50',
      totalSeats: 80,
      availableSeats: 80,
      latitude: 38.8781,
      longitude: -77.0228,
      imageUrl:
        'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1200&q=80',
    },
    {
      eventCode: 'EVT-ART-2027-03',
      name: 'Modern Architecture & Design Expo',
      description:
        'Curated exhibitions exploring sustainable urban spaces, parametric timber structures, and spatial lighting design.',
      venue: 'Tate Exchange Hall, London',
      category: 'Design',
      startsAt: new Date(now + 30 * dayMs),
      ticketPrice: '45.00',
      totalSeats: 60,
      availableSeats: 60,
      latitude: 51.5073,
      longitude: -0.1009,
      imageUrl:
        'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1200&q=80',
    },
    {
      eventCode: 'EVT-WORK-2027-04',
      name: 'TypeScript & PostgreSQL Performance Workshop',
      description:
        'Hands-on full-day workshop covering query planning, indexing strategies, lock contention analysis, and strict TypeScript patterns.',
      venue: 'Pier 27 Innovation Hub, Seattle',
      category: 'Workshop',
      startsAt: new Date(now + 9 * dayMs),
      ticketPrice: '199.00',
      totalSeats: 35,
      availableSeats: 35,
      latitude: 47.6027,
      longitude: -122.3361,
      imageUrl:
        'https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=1200&q=80',
    },
  ];

  for (const evt of sampleEvents) {
    await prisma.event.upsert({
      where: { eventCode: evt.eventCode },
      update: {
        latitude: evt.latitude,
        longitude: evt.longitude,
      },
      create: evt,
    });
  }

  console.log(`Seed complete. Admin account ensured for ${adminEmail}`);
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
