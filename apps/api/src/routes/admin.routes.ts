import type { FastifyInstance } from 'fastify';
import { ok } from '../lib/response.js';
import {
  adminLoginSchema,
  adminReservationsQuerySchema,
  updateAppointmentStatusSchema,
  updateOptionSchema,
  updateReservationStatusSchema,
  updateSettingsSchema,
} from '../schemas/api.schemas.js';
import {
  getAdminAnalytics,
  updateSiteSettings,
  verifyAdminCredentials,
} from '../services/admin.service.js';
import { listAppointmentsForAdmin, updateAppointmentStatus } from '../services/community.service.js';
import { listAllOptionsForAdmin, updateOption } from '../services/product.service.js';
import {
  listReservationsForAdmin,
  updateReservationStatus,
} from '../services/reservation.service.js';

export async function registerAdminRoutes(app: FastifyInstance) {
  app.post(
    '/api/admin/auth/login',
    { schema: { tags: ['Admin Auth'], summary: 'Authenticate an administrator and receive a JWT Bearer token' } },
    async (request) => {
      const parsed = adminLoginSchema.parse(request.body);
      const admin = await verifyAdminCredentials(parsed.email, parsed.password);
      const token = app.jwt.sign({
        sub: admin.id,
        email: admin.email,
        name: admin.name,
      });
      return ok({ token, admin });
    }
  );

  app.get(
    '/api/admin/auth/me',
    {
      preHandler: [app.authenticate],
      schema: { tags: ['Admin Auth'], summary: 'Get current authenticated administrator profile', security: [{ bearerAuth: [] }] },
    },
    async (request) =>
      ok({
        id: request.user.sub,
        email: request.user.email,
        name: request.user.name,
      })
  );

  app.get(
    '/api/admin/analytics',
    {
      preHandler: [app.authenticate],
      schema: { tags: ['Admin Analytics'], summary: 'Retrieve storefront KPIs, finish popularity, and 7-day config save trend', security: [{ bearerAuth: [] }] },
    },
    async () => ok(await getAdminAnalytics())
  );

  app.get(
    '/api/admin/reservations',
    {
      preHandler: [app.authenticate],
      schema: { tags: ['Admin Reservations'], summary: 'List reservations with pagination, status filter, and search', security: [{ bearerAuth: [] }] },
    },
    async (request) => {
      const query = adminReservationsQuerySchema.parse(request.query);
      return ok(await listReservationsForAdmin(query));
    }
  );

  app.patch<{ Params: { id: string } }>(
    '/api/admin/reservations/:id/status',
    {
      preHandler: [app.authenticate],
      schema: { tags: ['Admin Reservations'], summary: 'Update reservation production/fulfillment status', security: [{ bearerAuth: [] }] },
    },
    async (request) => {
      const body = updateReservationStatusSchema.parse(request.body);
      return ok(await updateReservationStatus(request.params.id, body.status));
    }
  );

  app.get(
    '/api/admin/appointments',
    {
      preHandler: [app.authenticate],
      schema: { tags: ['Admin Lounges'], summary: 'List private listening lounge appointments', security: [{ bearerAuth: [] }] },
    },
    async () => ok(await listAppointmentsForAdmin())
  );

  app.patch<{ Params: { id: string } }>(
    '/api/admin/appointments/:id/status',
    {
      preHandler: [app.authenticate],
      schema: { tags: ['Admin Lounges'], summary: 'Update lounge appointment status', security: [{ bearerAuth: [] }] },
    },
    async (request) => {
      const body = updateAppointmentStatusSchema.parse(request.body);
      return ok(await updateAppointmentStatus(request.params.id, body.status));
    }
  );

  app.get(
    '/api/admin/options',
    {
      preHandler: [app.authenticate],
      schema: { tags: ['Admin Catalog'], summary: 'List all product options across models for SKU management', security: [{ bearerAuth: [] }] },
    },
    async () => ok(await listAllOptionsForAdmin())
  );

  app.patch<{ Params: { id: string } }>(
    '/api/admin/options/:id',
    {
      preHandler: [app.authenticate],
      schema: { tags: ['Admin Catalog'], summary: 'Update option price delta or in-stock status in real time', security: [{ bearerAuth: [] }] },
    },
    async (request) => {
      const body = updateOptionSchema.parse(request.body);
      return ok(await updateOption(request.params.id, body));
    }
  );

  app.put(
    '/api/admin/settings',
    {
      preHandler: [app.authenticate],
      schema: { tags: ['Admin CMS'], summary: 'Update storefront CMS copy and announcements', security: [{ bearerAuth: [] }] },
    },
    async (request) => {
      const body = updateSettingsSchema.parse(request.body);
      return ok(await updateSiteSettings(body));
    }
  );
}
