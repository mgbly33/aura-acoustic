import crypto from 'node:crypto';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../lib/response.js';
import type { CreateAppointmentInput, CreateReviewInput } from '../schemas/api.schemas.js';
import { formatSavedConfig } from './config.service.js';

export async function listPublicGallery(productSlug?: string) {
  const configs = await prisma.savedConfig.findMany({
    where: {
      isPublic: true,
      ...(productSlug && productSlug !== 'all' ? { product: { slug: productSlug } } : {}),
    },
    include: {
      product: {
        include: {
          options: { orderBy: [{ category: 'asc' }, { sortOrder: 'asc' }] },
        },
      },
    },
    orderBy: [{ upvotes: 'desc' }, { createdAt: 'desc' }],
    take: 24,
  });

  return configs.map(formatSavedConfig);
}

export async function upvoteGalleryConfig(shareCode: string) {
  const normalized = shareCode.trim().toUpperCase();
  const existing = await prisma.savedConfig.findUnique({ where: { shareCode: normalized, isPublic: true } });
  if (!existing) {
    throw new AppError(404, 'CONFIG_NOT_FOUND', `Configuration '${normalized}' not found`);
  }

  const updated = await prisma.savedConfig.update({
    where: { shareCode: normalized },
    data: { upvotes: { increment: 1 } },
    include: {
      product: {
        include: {
          options: { orderBy: [{ category: 'asc' }, { sortOrder: 'asc' }] },
        },
      },
    },
  });

  return formatSavedConfig(updated);
}

export async function validatePromoCode(code: string, orderAmount: number) {
  const normalized = code.trim().toUpperCase();
  const promo = await prisma.promoCode.findUnique({ where: { code: normalized } });
  if (!promo || !promo.active) {
    throw new AppError(404, 'INVALID_PROMO', `Promo code '${normalized}' is invalid or expired`);
  }
  if (orderAmount < promo.minOrderAmount) {
    throw new AppError(
      400,
      'PROMO_MIN_NOT_MET',
      `Minimum order amount ¥${promo.minOrderAmount} required for code ${normalized}`
    );
  }
  return {
    code: promo.code,
    labelZh: promo.labelZh,
    labelEn: promo.labelEn,
    discountAmount: promo.discountAmount,
    minOrderAmount: promo.minOrderAmount,
  };
}

export async function createListeningAppointment(input: CreateAppointmentInput) {
  const now = new Date();
  const ymd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const bookingNo = `APT-${ymd}-${crypto.randomInt(10, 99)}${
    'ABCDEFGHJKLMNPQRSTUVWXYZ'[crypto.randomInt(0, 24)]
  }`;

  return prisma.listeningAppointment.create({
    data: {
      bookingNo,
      loungeCity: input.loungeCity,
      preferredDate: input.preferredDate,
      timeSlot: input.timeSlot,
      productSlug: input.productSlug,
      guestName: input.guestName,
      guestEmail: input.guestEmail.toLowerCase(),
      guestPhone: input.guestPhone,
      musicGenre: input.musicGenre || null,
      status: 'CONFIRMED',
    },
  });
}

export async function listAppointmentsForAdmin() {
  return prisma.listeningAppointment.findMany({
    orderBy: { createdAt: 'desc' },
  });
}

export async function updateAppointmentStatus(id: string, status: string) {
  const existing = await prisma.listeningAppointment.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(404, 'APPOINTMENT_NOT_FOUND', 'Appointment not found');
  }
  return prisma.listeningAppointment.update({
    where: { id },
    data: { status },
  });
}

export async function listProductReviews(productSlug?: string) {
  return prisma.productReview.findMany({
    where: productSlug && productSlug !== 'all' ? { product: { slug: productSlug } } : undefined,
    include: {
      product: {
        select: { slug: true, nameZh: true, nameEn: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function createProductReview(input: CreateReviewInput) {
  const product = await prisma.productModel.findUnique({ where: { slug: input.productSlug } });
  if (!product) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', `Product '${input.productSlug}' not found`);
  }

  return prisma.productReview.create({
    data: {
      productId: product.id,
      authorName: input.authorName,
      authorTitle: input.authorTitle,
      city: input.city,
      rating: input.rating,
      soundstageScore: input.soundstageScore,
      ancScore: input.ancScore,
      craftScore: input.craftScore,
      titleZh: input.title,
      titleEn: input.title,
      bodyZh: input.body,
      bodyEn: input.body,
      verified: true,
    },
    include: {
      product: {
        select: { slug: true, nameZh: true, nameEn: true },
      },
    },
  });
}
