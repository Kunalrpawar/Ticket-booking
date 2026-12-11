export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'EventPulse — Event Ticket Booking API',
    version: '1.0.0',
    description:
      'Concurrency-safe Event Ticket Booking System built with Express, TypeScript, Prisma, and PostgreSQL.',
  },
  servers: [{ url: '/api', description: 'API Base Path' }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          error: {
            type: 'object',
            properties: {
              code: { type: 'string', example: 'INSUFFICIENT_SEATS' },
              message: { type: 'string', example: 'Not enough tickets are available.' },
            },
          },
        },
      },
      Event: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          eventCode: { type: 'string', example: 'EVT-CONF-2027-01' },
          name: { type: 'string', example: 'Global Systems Engineering Summit' },
          description: { type: 'string' },
          venue: { type: 'string', example: 'Moscone West, San Francisco' },
          category: { type: 'string', example: 'Technology' },
          startsAt: { type: 'string', format: 'date-time' },
          ticketPrice: { type: 'string', example: '149.00' },
          totalSeats: { type: 'integer', example: 120 },
          availableSeats: { type: 'integer', example: 118 },
          imageUrl: { type: 'string', nullable: true },
        },
      },
      Booking: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          userId: { type: 'string', format: 'uuid' },
          eventId: { type: 'string', format: 'uuid' },
          tickets: { type: 'integer', example: 2 },
          unitPriceAtBooking: { type: 'string', example: '149.00' },
          totalPrice: { type: 'string', example: '298.00' },
          status: { type: 'string', enum: ['CONFIRMED', 'CANCELLED'] },
          bookedAt: { type: 'string', format: 'date-time' },
          cancelledAt: { type: 'string', format: 'date-time', nullable: true },
        },
      },
    },
  },
  paths: {
    '/health': {
      get: {
        summary: 'Health check',
        tags: ['System'],
        responses: {
          200: { description: 'Service and PostgreSQL are healthy' },
          503: { description: 'Database unavailable' },
        },
      },
    },
    '/auth/register': {
      post: {
        summary: 'Register a new user account',
        tags: ['Auth'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password'],
                properties: {
                  name: { type: 'string', example: 'Alice Johnson' },
                  email: { type: 'string', format: 'email', example: 'alice@example.com' },
                  password: { type: 'string', example: 'Password123!' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'User registered and JWT issued' },
          400: { description: 'Validation error' },
          409: { description: 'Email already exists' },
        },
      },
    },
    '/auth/login': {
      post: {
        summary: 'Authenticate and receive a JWT access token',
        tags: ['Auth'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Login successful' },
          401: { description: 'Invalid credentials' },
        },
      },
    },
    '/auth/me': {
      get: {
        summary: 'Get authenticated user profile',
        tags: ['Auth'],
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Authenticated user profile' },
          401: { description: 'Missing or invalid JWT' },
        },
      },
    },
    '/events': {
      get: {
        summary: 'List upcoming events with pagination',
        tags: ['Events'],
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 12 } },
          {
            name: 'sortBy',
            in: 'query',
            schema: { type: 'string', enum: ['startsAt', 'ticketPrice', 'createdAt', 'name'] },
          },
          { name: 'sortOrder', in: 'query', schema: { type: 'string', enum: ['asc', 'desc'] } },
        ],
        responses: { 200: { description: 'Paginated upcoming events' } },
      },
      post: {
        summary: 'Create a new event (ADMIN)',
        tags: ['Events'],
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/Event' },
            },
          },
        },
        responses: {
          201: { description: 'Event created' },
          400: { description: 'Validation error' },
          401: { description: 'Unauthorized' },
          403: { description: 'Forbidden (Admin only)' },
          409: { description: 'Duplicate event code' },
        },
      },
    },
    '/events/search': {
      get: {
        summary: 'Search and filter events server-side',
        tags: ['Events'],
        parameters: [
          { name: 'q', in: 'query', schema: { type: 'string' } },
          { name: 'name', in: 'query', schema: { type: 'string' } },
          { name: 'venue', in: 'query', schema: { type: 'string' } },
          { name: 'category', in: 'query', schema: { type: 'string' } },
          { name: 'startDate', in: 'query', schema: { type: 'string', format: 'date-time' } },
          { name: 'endDate', in: 'query', schema: { type: 'string', format: 'date-time' } },
          { name: 'minPrice', in: 'query', schema: { type: 'number' } },
          { name: 'maxPrice', in: 'query', schema: { type: 'number' } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 12 } },
        ],
        responses: { 200: { description: 'Matching events' } },
      },
    },
    '/events/{id}': {
      get: {
        summary: 'Get event details by ID',
        tags: ['Events'],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 200: { description: 'Event details' }, 404: { description: 'Event not found' } },
      },
      put: {
        summary: 'Update an event (ADMIN)',
        tags: ['Events'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 200: { description: 'Event updated' }, 400: { description: 'Invalid capacity' }, 403: { description: 'Forbidden' }, 404: { description: 'Not found' }, 409: { description: 'Duplicate code' } },
      },
      delete: {
        summary: 'Delete an event per integrity policy (ADMIN)',
        tags: ['Events'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 200: { description: 'Event deleted (HARD or SOFT)' }, 403: { description: 'Forbidden' }, 404: { description: 'Not found' }, 409: { description: 'Event has active confirmed bookings' } },
      },
    },
    '/events/{id}/add-seats': {
      post: {
        summary: 'Atomically add seats to an event (ADMIN)',
        tags: ['Events'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['additionalSeats'],
                properties: { additionalSeats: { type: 'integer', example: 25 } },
              },
            },
          },
        },
        responses: { 200: { description: 'Seats added' } },
      },
    },
    '/events/{id}/bookings': {
      get: {
        summary: 'List bookings and revenue summary for an event (ADMIN)',
        tags: ['Events'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 200: { description: 'Event booking summary' } },
      },
    },
    '/events/{id}/book': {
      post: {
        summary: 'Book tickets atomically for an upcoming event',
        tags: ['Bookings'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['tickets'],
                properties: { tickets: { type: 'integer', minimum: 1, example: 2 } },
              },
            },
          },
        },
        responses: {
          201: { description: 'Booking confirmed' },
          400: { description: 'Validation error or event already started' },
          401: { description: 'Unauthorized' },
          404: { description: 'Event not found' },
          409: { description: 'Insufficient seats' },
        },
      },
    },
    '/bookings/me': {
      get: {
        summary: 'Get authenticated user booking history',
        tags: ['Bookings'],
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'status', in: 'query', schema: { type: 'string', enum: ['CONFIRMED', 'CANCELLED'] } },
          { name: 'timeframe', in: 'query', schema: { type: 'string', enum: ['upcoming', 'past'] } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
        ],
        responses: { 200: { description: 'User booking history' } },
      },
    },
    '/bookings/{id}/cancel': {
      post: {
        summary: 'Cancel an eligible booking (Owner only)',
        tags: ['Bookings'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: {
          200: { description: 'Booking cancelled and seats restored' },
          400: { description: 'Already cancelled or event already started' },
          401: { description: 'Unauthorized' },
          403: { description: 'Forbidden (Not booking owner)' },
          404: { description: 'Booking not found' },
        },
      },
    },
  },
};
