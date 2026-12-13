import jwt, { JwtPayload } from 'jsonwebtoken';
import { env } from '../config/env';
import { AuthUser, Role } from '../types/domain';

/**
 * Signs a short-lived access token. Only non-sensitive identity claims are
 * embedded; the password hash never leaves the database.
 */
export function signToken(user: AuthUser): string {
  return jwt.sign({ email: user.email, role: user.role }, env.jwtSecret, {
    subject: user.id,
    expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });
}

/**
 * Verifies a bearer token and extracts the authenticated principal.
 * Throws when the token is missing, malformed, expired, or signed elsewhere.
 */
export function verifyToken(token: string): AuthUser {
  const payload = jwt.verify(token, env.jwtSecret) as JwtPayload;

  if (!payload.sub || typeof payload.email !== 'string' || !isRole(payload.role)) {
    throw new Error('Malformed token payload');
  }

  return { id: payload.sub, email: payload.email, role: payload.role };
}

function isRole(value: unknown): value is Role {
  return value === 'user' || value === 'admin';
}
