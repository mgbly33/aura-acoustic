import cors from '@fastify/cors';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import Fastify from 'fastify';
import { ZodError } from 'zod';
import { AppError, fail } from './lib/response.js';
import { registerAuthPlugin } from './plugins/auth.js';
import { registerAdminRoutes } from './routes/admin.routes.js';
import { registerPublicRoutes } from './routes/public.routes.js';

export async function buildApp(options?: { logger?: boolean }) {
  const app = Fastify({
    logger: options?.logger ?? false,
  });

  await app.register(cors, {
    origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : true,
    credentials: true,
  });

  await app.register(swagger, {
    openapi: {
      info: {
        title: 'AURA Acoustic Flagship & 3D Studio API',
        description:
          'REST API powering the AURA flagship storefront, 3D hardware configurator, reservation flow, and admin console.',
        version: '1.0.0',
      },
      components: {
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
          },
        },
      },
    },
  });

  await app.register(swaggerUi, {
    routePrefix: '/api/docs',
    uiConfig: {
      docExpansion: 'list',
      deepLinking: false,
    },
  });

  await registerAuthPlugin(app);

  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send(fail(error.code, error.message));
    }

    if (error instanceof ZodError) {
      const details = error.issues
        .map((issue) => `${issue.path.join('.') || 'body'}: ${issue.message}`)
        .join('; ');
      return reply.status(400).send(fail('VALIDATION_ERROR', details));
    }

    if (
      typeof error === 'object' &&
      error !== null &&
      'validation' in error &&
      error.validation
    ) {
      const msg =
        'message' in error && typeof error.message === 'string'
          ? error.message
          : 'Invalid request';
      return reply.status(400).send(fail('VALIDATION_ERROR', msg));
    }

    app.log.error(error);
    return reply
      .status(500)
      .send(fail('INTERNAL_SERVER_ERROR', 'An unexpected server error occurred'));
  });

  app.setNotFoundHandler((_request, reply) => {
    return reply.status(404).send(fail('NOT_FOUND', 'Requested resource was not found'));
  });

  await registerPublicRoutes(app);
  await registerAdminRoutes(app);

  return app;
}
