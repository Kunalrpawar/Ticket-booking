import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env';
import { prisma } from './config/prisma';
import { errorHandler } from './middleware/errorHandler';
import { authRouter } from './modules/auth/auth.routes';
import { eventRouter } from './modules/events/event.routes';
import { sendSuccess } from './shared/utils/response';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()),
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return sendSuccess(res, { status: 'ok', database: 'connected' }, 'Service is healthy');
    } catch {
      return res.status(503).json({
        success: false,
        error: { code: 'SERVICE_UNAVAILABLE', message: 'Database connection unavailable' },
      });
    }
  });

  app.use('/api/auth', authRouter);
  app.use('/api/events', eventRouter);

  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      error: { code: 'ROUTE_NOT_FOUND', message: 'Endpoint not found' },
    });
  });

  app.use(errorHandler);
  return app;
}

export const app = createApp();
