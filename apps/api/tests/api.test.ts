import 'dotenv/config';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';

describe('AURA Acoustic 2.0 REST API Integration Tests', () => {
  let app: FastifyInstance;
  let adminToken = '';
  let createdShareCode = '';
  let createdOrderNo = '';
  let createdReservationId = '';
  let createdAppointmentId = '';
  let createdReviewId = '';
  let testedOptionId = '';
  let originalOptionState: { priceDelta: number; inStock: boolean } | null = null;

  beforeAll(async () => {
    app = await buildApp({ logger: false });
    await app.ready();
  });

  afterAll(async () => {
    if (createdReservationId) {
      await prisma.reservation.deleteMany({ where: { id: createdReservationId } });
    }
    if (createdShareCode) {
      await prisma.savedConfig.deleteMany({ where: { shareCode: createdShareCode } });
    }
    if (createdAppointmentId) {
      await prisma.listeningAppointment.deleteMany({ where: { id: createdAppointmentId } });
    }
    if (createdReviewId) {
      await prisma.productReview.deleteMany({ where: { id: createdReviewId } });
    }
    if (testedOptionId && originalOptionState) {
      await prisma.productOption.update({
        where: { id: testedOptionId },
        data: originalOptionState,
      });
    }
    await app.close();
    await prisma.$disconnect();
  });

  it('1. GET /api/health returns v2.0 uniform payload', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/health' });
    expect(res.statusCode).toBe(200);
    expect(res.json().data.version).toBe('2.0.0');
  });

  it('2. GET /api/products returns flagship models with expanded finishes and accessories', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/products' });
    expect(res.statusCode).toBe(200);
    const auraOne = res.json().data.find((p: { slug: string }) => p.slug === 'aura-one');
    expect(auraOne.groupedOptions.finish.length).toBeGreaterThanOrEqual(5);
    expect(auraOne.groupedOptions.cushion.length).toBeGreaterThanOrEqual(4);
  });

  it('3. POST /api/configs recalculates price server-side and supports engravingFont + gallery publish', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/configs',
      payload: {
        productSlug: 'aura-one',
        finishCode: 'warm-terracotta',
        cushionCode: 'lambskin-sand',
        accessoryCodes: ['balanced-cable'],
        engravingText: 'vitest 2026',
        engravingFont: 'serif',
        creatorName: 'Vitest Curator',
        isPublic: true,
        totalPrice: 1,
      },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body.data.totalPrice).toBe(4698);
    expect(body.data.engravingFont).toBe('serif');
    expect(body.data.isPublic).toBe(true);
    createdShareCode = body.data.shareCode;
  });

  it('4. GET /api/configs/:shareCode restores saved configuration', async () => {
    const res = await app.inject({ method: 'GET', url: `/api/configs/${createdShareCode}` });
    expect(res.statusCode).toBe(200);
    expect(res.json().data.engravingText).toBe('VITEST 2026');
    expect(res.json().data.engravingFont).toBe('serif');
  });

  it('keeps default saves out of the gallery and requires explicit publication for votes', async () => {
    const save = await app.inject({ method: 'POST', url: '/api/configs', payload: {
      productSlug: 'aura-one', finishCode: 'warm-terracotta', cushionCode: 'lambskin-sand',
      engravingText: 'PRIVATE TEST', creatorName: 'Private test creator',
    } });
    expect(save.statusCode).toBe(201);
    const privateConfig = save.json().data;
    try {
      expect(privateConfig.isPublic).toBe(false);
      expect(privateConfig.shareCode).toMatch(/^AUR-[0-9A-F]{32}$/);
      const gallery = await app.inject({ method: 'GET', url: '/api/gallery' });
      const codes = gallery.json().data.map((config: { shareCode: string }) => config.shareCode);
      expect(codes).not.toContain(privateConfig.shareCode);
      expect(codes).toContain(createdShareCode);
      const vote = await app.inject({ method: 'POST', url: `/api/gallery/${privateConfig.shareCode}/upvote` });
      expect(vote.statusCode).toBe(404);
    } finally {
      await prisma.savedConfig.delete({ where: { id: privateConfig.id } });
    }
  });

  it('5. GET /api/gallery & POST /api/gallery/:shareCode/upvote work end-to-end', async () => {
    const galleryRes = await app.inject({ method: 'GET', url: '/api/gallery' });
    expect(galleryRes.statusCode).toBe(200);
    expect(galleryRes.json().data.length).toBeGreaterThanOrEqual(5);

    const upvoteRes = await app.inject({
      method: 'POST',
      url: `/api/gallery/${createdShareCode}/upvote`,
    });
    expect(upvoteRes.statusCode).toBe(200);
    expect(upvoteRes.json().data.upvotes).toBe(1);
  });

  it('6. POST /api/promos/validate verifies VIP promo codes and rejects invalid codes', async () => {
    const okRes = await app.inject({
      method: 'POST',
      url: '/api/promos/validate',
      payload: { code: 'aura2026', orderAmount: 4698 },
    });
    expect(okRes.statusCode).toBe(200);
    expect(okRes.json().data.discountAmount).toBe(300);

    const badRes = await app.inject({
      method: 'POST',
      url: '/api/promos/validate',
      payload: { code: 'FAKECODE', orderAmount: 4698 },
    });
    expect(badRes.statusCode).toBe(404);
  });

  it('7. POST /api/reservations applies authoritative promo discount and lookup retrieves it', async () => {
    const createRes = await app.inject({
      method: 'POST',
      url: '/api/reservations',
      payload: {
        shareCode: createdShareCode,
        promoCode: 'AURA2026',
        customerName: 'Vitest Buyer',
        customerEmail: 'buyer.vitest@aura-audio.com',
        customerPhone: '13900001234',
        shippingCity: 'Shanghai',
      },
    });
    expect(createRes.statusCode).toBe(201);
    const data = createRes.json().data;
    expect(data.discountAmount).toBe(300);
    expect(data.totalPrice).toBe(4398); // 4698 - 300
    createdOrderNo = data.orderNo;
    createdReservationId = data.id;

    const lookupRes = await app.inject({
      method: 'POST',
      url: '/api/reservations/lookup',
      payload: { orderNo: createdOrderNo, email: 'buyer.vitest@aura-audio.com' },
    });
    expect(lookupRes.statusCode).toBe(200);
    expect(lookupRes.json().data.orderNo).toBe(createdOrderNo);
    expect(Object.keys(lookupRes.json().data).sort()).toEqual(['createdAt', 'orderNo', 'product', 'status']);
    expect(lookupRes.headers['cache-control']).toContain('no-store');
  });

  it('8. POST /api/appointments creates private lounge booking', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/appointments',
      payload: {
        loungeCity: 'shanghai',
        preferredDate: '2026-12-12',
        timeSlot: '15:00 - 16:00',
        productSlug: 'aura-one',
        guestName: 'Test Listener',
        guestEmail: 'listener@aura-audio.com',
        guestPhone: '13800138999',
        musicGenre: 'Jazz',
      },
    });
    expect(res.statusCode).toBe(201);
    expect(res.json().data.bookingNo).toMatch(/^APT-/);
    createdAppointmentId = res.json().data.id;
  });

  it('9. GET /api/reviews & POST /api/reviews manage audiophile reviews', async () => {
    const postRes = await app.inject({
      method: 'POST',
      url: '/api/reviews',
      payload: {
        productSlug: 'aura-one',
        authorName: 'Acoustic Critic',
        authorTitle: 'Mastering Engineer',
        city: 'Tokyo',
        rating: 5,
        soundstageScore: 98,
        ancScore: 96,
        craftScore: 99,
        title: 'Reference transparency',
        body: 'Astonishing transient speed and balanced studio tuning across all frequencies.',
      },
    });
    expect(postRes.statusCode).toBe(201);
    createdReviewId = postRes.json().data.id;

    const listRes = await app.inject({ method: 'GET', url: '/api/reviews?product=aura-one' });
    expect(listRes.statusCode).toBe(200);
    expect(listRes.json().data.length).toBeGreaterThanOrEqual(2);
  });

  it('10. Admin routes block unauthenticated requests and authenticate seeded admin', async () => {
    const unauth = await app.inject({ method: 'GET', url: '/api/admin/analytics' });
    expect(unauth.statusCode).toBe(401);

    const login = await app.inject({
      method: 'POST',
      url: '/api/admin/auth/login',
      payload: { email: 'admin@aura-audio.com', password: 'AuraAdmin2026!' },
    });
    expect(login.statusCode).toBe(200);
    adminToken = login.json().data.token;
  });

  it('11. Admin appointments & reservation status workflows succeed', async () => {
    const apts = await app.inject({
      method: 'GET',
      url: '/api/admin/appointments',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(apts.statusCode).toBe(200);
    expect(apts.json().data.length).toBeGreaterThanOrEqual(1);

    const patchApt = await app.inject({
      method: 'PATCH',
      url: `/api/admin/appointments/${createdAppointmentId}/status`,
      headers: { Authorization: `Bearer ${adminToken}` },
      payload: { status: 'COMPLETED' },
    });
    expect(patchApt.statusCode).toBe(200);
    expect(patchApt.json().data.status).toBe('COMPLETED');

    const patchOrder = await app.inject({
      method: 'PATCH',
      url: `/api/admin/reservations/${createdReservationId}/status`,
      headers: { Authorization: `Bearer ${adminToken}` },
      payload: { status: 'PRODUCTION' },
    });
    expect(patchOrder.statusCode).toBe(200);
    expect(patchOrder.json().data.status).toBe('PRODUCTION');
  });

  it('12. Admin SKU stock toggle blocks out-of-stock config saving', async () => {
    const productRes = await app.inject({ method: 'GET', url: '/api/products/aura-one' });
    const sage = productRes
      .json()
      .data.groupedOptions.finish.find((f: { code: string }) => f.code === 'sage-moss');
    testedOptionId = sage.id;
    originalOptionState = { priceDelta: sage.priceDelta, inStock: sage.inStock };

    await app.inject({
      method: 'PATCH',
      url: `/api/admin/options/${testedOptionId}`,
      headers: { Authorization: `Bearer ${adminToken}` },
      payload: { inStock: false },
    });

    const blocked = await app.inject({
      method: 'POST',
      url: '/api/configs',
      payload: {
        productSlug: 'aura-one',
        finishCode: 'sage-moss',
        cushionCode: 'lambskin-charcoal',
        accessoryCodes: [],
      },
    });
    expect(blocked.statusCode).toBe(409);
    expect(blocked.json().error.code).toBe('OUT_OF_STOCK');
  });
});
