import bcrypt from 'bcrypt';
import { env } from '../../config/env';
import { ConflictError, UnauthorizedError } from '../../errors/AppError';
import { PublicUser, toPublicUser, UserRecord } from '../../types/domain';
import { generateId } from '../../utils/id';
import { signToken } from '../../utils/jwt';
import { UserRepository } from '../users/user.repository';
import { LoginInput, RegisterInput } from './auth.schema';

export interface AuthResult {
  token: string;
  user: PublicUser;
}

/** Cost factor kept low in tests to keep the suite fast. */
const BCRYPT_ROUNDS = env.nodeEnv === 'test' ? 4 : 10;

/** Handles account creation and credential verification. */
export class AuthService {
  constructor(private readonly users: UserRepository) {}

  async register(input: RegisterInput): Promise<AuthResult> {
    const existing = this.users.findByEmail(input.email);
    if (existing) {
      throw new ConflictError('Email is already registered', 'EMAIL_TAKEN');
    }

    const user = this.users.create({
      id: generateId(),
      name: input.name,
      email: input.email,
      passwordHash: await bcrypt.hash(input.password, BCRYPT_ROUNDS),
      // Public registration can never escalate privileges.
      role: 'user',
      createdAt: new Date().toISOString(),
    });

    return this.buildResult(user);
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const user = this.users.findByEmail(input.email);
    const passwordMatches = user
      ? await bcrypt.compare(input.password, user.passwordHash)
      : false;

    if (!user || !passwordMatches) {
      throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    return this.buildResult(user);
  }

  private buildResult(user: UserRecord): AuthResult {
    return {
      token: signToken({ id: user.id, email: user.email, role: user.role }),
      user: toPublicUser(user),
    };
  }
}
