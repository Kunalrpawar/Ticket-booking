import { Role } from '@prisma/client';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { testPrisma } from './testDb';

export async function createTestUser(options?: {
  name?: string;
  email?: string;
  password?: string;
  role?: Role;
}) {
  const name = options?.name ?? 'Test User';
  const email = (options?.email ?? `user-${Date.now()}-${Math.random()}@example.com`).toLowerCase();
  const password = options?.password ?? 'Password123!';
  const role = options?.role ?? Role.USER;

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await testPrisma.user.create({
    data: { name, email, passwordHash, role },
  });

  const secret = process.env.JWT_SECRET ?? 'local-dev-jwt-secret-key-at-least-32-characters-long';
  const token = jwt.sign({ sub: user.id, email: user.email, role: user.role }, secret, {
    expiresIn: '1d',
  });

  return { user, token };
}
