import fastifyJwt from '@fastify/jwt';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { AppError } from '../lib/response.js';

export interface AdminJwtPayload {
  sub: string;
  email: string;
  name: string;
}

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: AdminJwtPayload;
    user: AdminJwtPayload;
  }
}

declare module 'fastify' {
  interface FastifyInstance {
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}

export async function registerAuthPlugin(app: FastifyInstance) {
  const devSecret = 'aura-acoustic-super-secret-jwt-key-2026';
  const secret = process.env.JWT_SECRET?.trim() || devSecret;
  if ((process.env.NODE_ENV === 'production' || process.env.NETLIFY_DB_URL) &&
      (secret.length < 32 || [devSecret, 'replace-with-strong-32-char-secret'].includes(secret))) {
    throw new Error('Configure a private JWT_SECRET of at least 32 characters');
  }

  await app.register(fastifyJwt, {
    secret,
    sign: {
      expiresIn: '12h',
    },
  });

  app.decorate('authenticate', async (request: FastifyRequest, _reply: FastifyReply) => {
    try {
      await request.jwtVerify();
    } catch {
      throw new AppError(401, 'UNAUTHORIZED', 'Invalid or missing authentication token');
    }
  });
}
