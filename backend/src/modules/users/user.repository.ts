import { Prisma, Role, User } from '@prisma/client';
import { prisma } from '../../config/prisma';

export interface CreateUserInput {
  name: string;
  email: string;
  passwordHash: string;
  role?: Role;
}

export class UserRepository {
  async findByEmail(email: string, tx?: Prisma.TransactionClient): Promise<User | null> {
    const client = tx ?? prisma;
    return client.user.findUnique({ where: { email: email.toLowerCase() } });
  }

  async findById(id: string, tx?: Prisma.TransactionClient): Promise<User | null> {
    const client = tx ?? prisma;
    return client.user.findUnique({ where: { id } });
  }

  async create(input: CreateUserInput, tx?: Prisma.TransactionClient): Promise<User> {
    const client = tx ?? prisma;
    return client.user.create({
      data: {
        name: input.name,
        email: input.email.toLowerCase(),
        passwordHash: input.passwordHash,
        role: input.role ?? Role.USER,
      },
    });
  }
}

export const userRepository = new UserRepository();
