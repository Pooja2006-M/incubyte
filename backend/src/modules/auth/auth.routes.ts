import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { loginSchema, registerSchema } from './auth.schema';
import { AuthService } from './auth.service';

/** Public authentication endpoints. */
export function createAuthRouter(service: AuthService): Router {
  const router = Router();

  router.post(
    '/register',
    asyncHandler(async (req, res) => {
      const input = registerSchema.parse(req.body);
      res.status(201).json(await service.register(input));
    })
  );

  router.post(
    '/login',
    asyncHandler(async (req, res) => {
      const input = loginSchema.parse(req.body);
      res.status(200).json(await service.login(input));
    })
  );

  return router;
}
