import { NextFunction, Request, Response } from 'express';
import { ForbiddenError, UnauthorizedError } from '../errors/AppError';
import { verifyToken } from '../utils/jwt';

/**
 * Requires a valid `Authorization: Bearer <token>` header and attaches the
 * authenticated principal to the request.
 */
export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    next(new UnauthorizedError('Authentication token is required', 'UNAUTHORIZED'));
    return;
  }

  try {
    req.user = verifyToken(header.slice('Bearer '.length).trim());
    next();
  } catch {
    next(new UnauthorizedError('Invalid or expired token', 'INVALID_TOKEN'));
  }
}

/** Allows the request through only for admin principals. */
export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  if (req.user?.role !== 'admin') {
    next(new ForbiddenError('Admin access is required', 'ADMIN_ONLY'));
    return;
  }

  next();
}
