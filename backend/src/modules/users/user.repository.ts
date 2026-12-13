import Database from 'better-sqlite3';
import { Role, UserRecord } from '../../types/domain';

interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: Role;
  created_at: string;
}

export interface CreateUserInput {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  createdAt: string;
}

/** Data-access layer for the `users` table. */
export class UserRepository {
  constructor(private readonly db: Database.Database) {}

  findByEmail(email: string): UserRecord | undefined {
    const row = this.db
      .prepare('SELECT * FROM users WHERE email = ?')
      .get(email) as UserRow | undefined;

    return row ? mapRow(row) : undefined;
  }

  findById(id: string): UserRecord | undefined {
    const row = this.db
      .prepare('SELECT * FROM users WHERE id = ?')
      .get(id) as UserRow | undefined;

    return row ? mapRow(row) : undefined;
  }

  create(input: CreateUserInput): UserRecord {
    this.db
      .prepare(
        `INSERT INTO users (id, name, email, password_hash, role, created_at)
         VALUES (@id, @name, @email, @passwordHash, @role, @createdAt)`
      )
      .run(input);

    return {
      id: input.id,
      name: input.name,
      email: input.email,
      passwordHash: input.passwordHash,
      role: input.role,
      createdAt: input.createdAt,
    };
  }

  count(): number {
    const { total } = this.db
      .prepare('SELECT COUNT(*) AS total FROM users')
      .get() as { total: number };
    return total;
  }
}

function mapRow(row: UserRow): UserRecord {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role,
    createdAt: row.created_at,
  };
}
