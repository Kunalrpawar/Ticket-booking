import { BookingStatus } from '@prisma/client';
import { z } from 'zod';

export const bookingIdParamSchema = z.object({
  id: z.string().uuid('Invalid booking ID format'),
});

export const bookTicketsSchema = z.object({
  tickets: z
    .number({ invalid_type_error: 'tickets must be an integer' })
    .int('tickets must be a whole integer')
    .min(1, 'Must book at least 1 ticket')
    .max(100, 'Cannot book more than 100 tickets in a single order'),
});

export const listMyBookingsQuerySchema = z.object({
  status: z.nativeEnum(BookingStatus).optional(),
  timeframe: z.enum(['upcoming', 'past']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
export type ListMyBookingsQuery = z.infer<typeof listMyBookingsQuerySchema>;
