import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

export interface EnvConfig {
  port: number;
  nodeEnv: string;
  databasePath: string;
  testDatabasePath: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  adminName: string;
  adminEmail: string;
  adminPassword: string;
}

/**
 * Loads and validates runtime environment configuration.
 */
export function loadEnv(): EnvConfig {
  return {
    port: Number(process.env.PORT ?? 4000),
    nodeEnv: process.env.NODE_ENV ?? 'development',
    databasePath: process.env.DATABASE_PATH ?? './data/dev.db',
    testDatabasePath: process.env.TEST_DATABASE_PATH ?? './data/test.db',
    jwtSecret: process.env.JWT_SECRET ?? 'dev-secret-change-me',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '1d',
    adminName: process.env.ADMIN_NAME ?? 'System Admin',
    adminEmail: process.env.ADMIN_EMAIL ?? 'admin@events.local',
    adminPassword: process.env.ADMIN_PASSWORD ?? 'AdminPassword123!',
  };
}

export const env = loadEnv();
