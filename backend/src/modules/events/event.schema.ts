import { z } from 'zod';

export const eventIdParamSchema = z.object({
  id: z.string().uuid('Invalid event ID format'),
});

export const createEventSchema = z.object({
  eventCode: z
    .string()
    .trim()
    .min(3, 'Event code must be at least 3 characters')
    .max(40, 'Event code must be at most 40 characters')
    .regex(/^[A-Za-z0-9_-]+$/, 'Event code may only contain letters, numbers, - and _')
    .transform((v) => v.toUpperCase()),
  name: z.string().trim().min(3, 'Event name must be at least 3 characters').max(160),
  description: z.string().trim().min(5, 'Description must be at least 5 characters').max(4000),
  venue: z.string().trim().min(2, 'Venue must be at least 2 characters').max(200),
  category: z.string().trim().min(2, 'Category must be at least 2 characters').max(80),
  startsAt: z.string().datetime({ message: 'startsAt must be a valid ISO-8601 UTC datetime' }),
  ticketPrice: z.coerce
    .number()
    .finite('Ticket price must be a valid number')
    .min(0, 'Ticket price cannot be negative')
    .max(1000000, 'Ticket price exceeds maximum allowed'),
  totalSeats: z
    .number()
    .int('Total seats must be an integer')
    .min(1, 'Total seats must be at least 1')
    .max(1000000, 'Total seats exceeds maximum allowed'),
  imageUrl: z
    .string()
    .trim()
    .url('Image URL must be a valid URL')
    .optional()
    .or(z.literal(''))
    .transform((val) => (val ? val : undefined)),
});

export const updateEventSchema = createEventSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const addSeatsSchema = z.object({
  additionalSeats: z
    .number()
    .int('additionalSeats must be an integer')
    .min(1, 'additionalSeats must be at least 1')
    .max(100000, 'additionalSeats exceeds maximum increment'),
});

export const listEventsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
  sortBy: z.enum(['startsAt', 'ticketPrice', 'createdAt', 'name']).default('startsAt'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
  includePast: z
    .enum(['true', 'false'])
    .optional()
    .transform((val) => val === 'true'),
});

export const searchEventsQuerySchema = listEventsQuerySchema.extend({
  q: z.string().trim().max(120).optional(),
  name: z.string().trim().max(120).optional(),
  venue: z.string().trim().max(120).optional(),
  category: z.string().trim().max(80).optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  minPrice: z.coerce.number().finite().min(0).optional(),
  maxPrice: z.coerce.number().finite().min(0).optional(),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type AddSeatsInput = z.infer<typeof addSeatsSchema>;
export type ListEventsQuery = z.infer<typeof listEventsQuerySchema>;
export type SearchEventsQuery = z.infer<typeof searchEventsQuerySchema>;
