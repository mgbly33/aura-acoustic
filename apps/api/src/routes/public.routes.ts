import type { FastifyInstance } from 'fastify';
import { ok } from '../lib/response.js';
import {
  createAppointmentSchema,
  createConfigSchema,
  createReservationSchema,
  createReviewSchema,
  lookupReservationSchema,
  validatePromoSchema,
} from '../schemas/api.schemas.js';
import { getPublicSettings } from '../services/admin.service.js';
import {
  createListeningAppointment,
  createProductReview,
  listProductReviews,
  listPublicGallery,
  upvoteGalleryConfig,
  validatePromoCode,
} from '../services/community.service.js';
import { createSavedConfig, getSavedConfigByCode } from '../services/config.service.js';
import { getProductBySlug, listProducts } from '../services/product.service.js';
import { createReservation, lookupReservation } from '../services/reservation.service.js';

export async function registerPublicRoutes(app: FastifyInstance) {
  app.get(
    '/api/health',
    { schema: { tags: ['System'], summary: 'API health check' } },
    async () =>
      ok({
        status: 'ok',
        service: 'aura-acoustic-api',
        version: '2.0.0',
        timestamp: new Date().toISOString(),
      })
  );

  app.get(
    '/api/products',
    { schema: { tags: ['Products'], summary: 'List all flagship products and grouped customization options' } },
    async () => ok(await listProducts())
  );

  app.get<{ Params: { slug: string } }>(
    '/api/products/:slug',
    {
      schema: {
        tags: ['Products'],
        summary: 'Get a single flagship product by slug',
        params: { type: 'object', properties: { slug: { type: 'string' } }, required: ['slug'] },
      },
    },
    async (request) => ok(await getProductBySlug(request.params.slug))
  );

  app.post(
    '/api/configs',
    { schema: { tags: ['Studio Configurator'], summary: 'Save a bespoke 3D configuration and generate a share code' } },
    async (request, reply) => {
      const parsed = createConfigSchema.parse(request.body);
      const saved = await createSavedConfig(parsed);
      return reply.status(201).send(ok(saved));
    }
  );

  app.get<{ Params: { shareCode: string } }>(
    '/api/configs/:shareCode',
    {
      schema: {
        tags: ['Studio Configurator'],
        summary: 'Restore a saved 3D configuration by share code',
        params: { type: 'object', properties: { shareCode: { type: 'string' } }, required: ['shareCode'] },
      },
    },
    async (request) => ok(await getSavedConfigByCode(request.params.shareCode))
  );

  app.get<{ Querystring: { product?: string } }>(
    '/api/gallery',
    { schema: { tags: ['Community Gallery'], summary: 'List public bespoke 3D builds sorted by upvotes' } },
    async (request) => ok(await listPublicGallery(request.query.product))
  );

  app.post<{ Params: { shareCode: string } }>(
    '/api/gallery/:shareCode/upvote',
    { schema: { tags: ['Community Gallery'], summary: 'Upvote a public bespoke 3D build' } },
    async (request) => ok(await upvoteGalleryConfig(request.params.shareCode))
  );

  app.post(
    '/api/promos/validate',
    { schema: { tags: ['Reservations'], summary: 'Validate a VIP promo code against an order total' } },
    async (request) => {
      const parsed = validatePromoSchema.parse(request.body);
      return ok(await validatePromoCode(parsed.code, parsed.orderAmount));
    }
  );

  app.post(
    '/api/reservations',
    { schema: { tags: ['Reservations'], summary: 'Submit a bespoke hardware reservation order' } },
    async (request, reply) => {
      const parsed = createReservationSchema.parse(request.body);
      const reservation = await createReservation(parsed);
      return reply.status(201).send(ok(reservation));
    }
  );

  app.post(
    '/api/reservations/lookup',
    {
      schema: {
        tags: ['Reservations'],
        summary: 'Track reservation production and shipping status by orderNo and email',
        body: {
          type: 'object',
          properties: { orderNo: { type: 'string' }, email: { type: 'string' } },
          required: ['orderNo', 'email'],
        },
      },
    },
    async (request, reply) => {
      reply.header('Cache-Control', 'private, no-store');
      const parsed = lookupReservationSchema.parse(request.body);
      return ok(await lookupReservation(parsed.orderNo, parsed.email));
    }
  );

  app.post(
    '/api/appointments',
    { schema: { tags: ['Private Lounges'], summary: 'Book a private 1-on-1 listening lounge session' } },
    async (request, reply) => {
      const parsed = createAppointmentSchema.parse(request.body);
      const apt = await createListeningAppointment(parsed);
      return reply.status(201).send(ok(apt));
    }
  );

  app.get<{ Querystring: { product?: string } }>(
    '/api/reviews',
    { schema: { tags: ['Reviews'], summary: 'List verified audiophile reviews' } },
    async (request) => ok(await listProductReviews(request.query.product))
  );

  app.post(
    '/api/reviews',
    { schema: { tags: ['Reviews'], summary: 'Submit a listening review' } },
    async (request, reply) => {
      const parsed = createReviewSchema.parse(request.body);
      const review = await createProductReview(parsed);
      return reply.status(201).send(ok(review));
    }
  );

  app.get(
    '/api/settings/public',
    { schema: { tags: ['CMS'], summary: 'Get public storefront CMS settings' } },
    async () => ok(await getPublicSettings())
  );
}
