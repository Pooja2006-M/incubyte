import cors from 'cors';
import Database from 'better-sqlite3';
import express, { Application, NextFunction, Request, Response } from 'express';
import { createDatabase } from './db/database';
import { NotFoundError } from './errors/AppError';
import { errorHandler } from './middleware/errorHandler';
import { createAuthRouter } from './modules/auth/auth.routes';
import { AuthService } from './modules/auth/auth.service';
import { UserRepository } from './modules/users/user.repository';

/**
 * Creates and configures the Express application instance.
 * A database handle can be injected for tests; otherwise the default
 * environment-configured database is used.
 */
export function createApp(db: Database.Database = createDatabase()): Application {
  const app = express();

  app.use(cors());
  app.use(express.json());

  const users = new UserRepository(db);
  const authService = new AuthService(users);

  app.get('/api/health', (_req: Request, res: Response) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRouter(authService));

  app.use((_req: Request, _res: Response, next: NextFunction) => {
    next(new NotFoundError('Route not found', 'NOT_FOUND'));
  });

  app.use(errorHandler);

  return app;
}
