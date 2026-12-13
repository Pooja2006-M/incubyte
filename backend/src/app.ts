import cors from 'cors';
import express, { Application, NextFunction, Request, Response } from 'express';
import { NotFoundError } from './errors/AppError';
import { errorHandler } from './middleware/errorHandler';

/**
 * Creates and configures the Express application instance.
 */
export function createApp(): Application {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req: Request, res: Response) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use((_req: Request, _res: Response, next: NextFunction) => {
    next(new NotFoundError('Route not found', 'NOT_FOUND'));
  });

  app.use(errorHandler);

  return app;
}
