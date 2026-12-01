import crypto from 'node:crypto';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../lib/response.js';
import type { CreateReservationInput } from '../schemas/api.schemas.js';
import { validatePromoCode } from './community.service.js';
import {
  createSavedConfig,
  formatSavedConfig,
  type ParsedSelectedOptions,
  validateAndPriceConfig,
} from './config.service.js';

function generateOrderNo(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const suffix = crypto.randomInt(100, 999);
  const randChar = 'ABCDEFGHJKLMNPQRSTUVWXYZ'[crypto.randomInt(0, 24)];
  return `RES-${yyyy}${mm}${dd}-${suffix}${randChar}`;
}

export async function createReservation(input: CreateReservationInput) {
  let savedConfigId: string;
  let subtotalPrice: number;

  if (input.config) {
    const saved = await createSavedConfig(input.config);
    savedConfigId = saved.id;
    subtotalPrice = saved.totalPrice;
  } else if (input.shareCode) {
    const existing = await prisma.savedConfig.findUnique({
      where: { shareCode: input.shareCode.trim().toUpperCase() },
      include: { product: true },
    });
    if (!existing) {
      throw new AppError(404, 'CONFIG_NOT_FOUND', `Saved configuration '${input.shareCode}' not found`);
    }

    let parsed: ParsedSelectedOptions;
    try {
      parsed = JSON.parse(existing.selectedJson);
    } catch {
      throw new AppError(400, 'INVALID_CONFIG', 'Saved configuration data is corrupted');
    }

    const priced = await validateAndPriceConfig({
      productSlug: existing.product.slug,
      finishCode: parsed.finish,
      cushionCode: parsed.cushion,
      accessoryCodes: parsed.accessories ?? [],
      engravingText: existing.engravingText,
      engravingFont: (existing.engravingFont as 'mono' | 'serif' | 'sans') || 'mono',
      isPublic: existing.isPublic,
    });

    savedConfigId = existing.id;
    subtotalPrice = priced.totalPrice;
  } else {
    throw new AppError(400, 'MISSING_CONFIG', 'Either shareCode or config is required');
  }

  let appliedPromoCode: string | null = null;
  let discountAmount = 0;

  if (input.promoCode && input.promoCode.trim().length > 0) {
    const promo = await validatePromoCode(input.promoCode, subtotalPrice);
    appliedPromoCode = promo.code;
    discountAmount = promo.discountAmount;
  }

  const authoritativeTotalPrice = Math.max(0, subtotalPrice - discountAmount);

  let orderNo = generateOrderNo();
  for (let i = 0; i < 5; i++) {
    const dup = await prisma.reservation.findUnique({ where: { orderNo } });
    if (!dup) break;
    orderNo = generateOrderNo();
  }

  const reservation = await prisma.reservation.create({
    data: {
      orderNo,
      savedConfigId,
      customerName: input.customerName,
      customerEmail: input.customerEmail.toLowerCase(),
      customerPhone: input.customerPhone,
      shippingCity: input.shippingCity,
      note: input.note || null,
      promoCode: appliedPromoCode,
      discountAmount,
      status: 'PENDING',
      totalPrice: authoritativeTotalPrice,
    },
    include: {
      savedConfig: {
        include: {
          product: {
            include: { options: true },
          },
        },
      },
    },
  });

  return formatReservation(reservation);
}

export async function lookupReservation(orderNo: string, email: string) {
  const reservation = await prisma.reservation.findFirst({
    where: { orderNo: orderNo.trim().toUpperCase(), customerEmail: email.trim().toLowerCase() },
    select: {
      orderNo: true, createdAt: true, status: true,
      savedConfig: { select: { product: { select: { nameZh: true, nameEn: true } } } },
    },
  });

  if (!reservation) {
    throw new AppError(
      404,
      'RESERVATION_NOT_FOUND',
      'No reservation matched that order number and email combination'
    );
  }

  const { orderNo: reference, status, createdAt, savedConfig } = reservation;
  return { orderNo: reference, status, createdAt, product: savedConfig.product };
}

export async function listReservationsForAdmin(params: {
  page: number;
  pageSize: number;
  status: string;
  search?: string;
}) {
  const { page, pageSize, status, search } = params;

  const where: Record<string, unknown> = {};
  if (status && status !== 'ALL') {
    where.status = status;
  }
  if (search && search.trim().length > 0) {
    const q = search.trim();
    where.OR = [
      { orderNo: { contains: q } },
      { customerName: { contains: q } },
      { customerEmail: { contains: q } },
      { shippingCity: { contains: q } },
    ];
  }

  const [total, rows] = await Promise.all([
    prisma.reservation.count({ where }),
    prisma.reservation.findMany({
      where,
      include: {
        savedConfig: {
          include: {
            product: {
              include: { options: true },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return {
    items: rows.map(formatReservation),
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  };
}

export async function updateReservationStatus(id: string, status: string) {
  const existing = await prisma.reservation.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(404, 'RESERVATION_NOT_FOUND', 'Reservation not found');
  }

  const updated = await prisma.reservation.update({
    where: { id },
    data: { status },
    include: {
      savedConfig: {
        include: {
          product: {
            include: { options: true },
          },
        },
      },
    },
  });

  return formatReservation(updated);
}

function formatReservation(row: {
  id: string;
  orderNo: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingCity: string;
  note: string | null;
  promoCode: string | null;
  discountAmount: number;
  status: string;
  totalPrice: number;
  createdAt: Date;
  updatedAt: Date;
  savedConfig: Parameters<typeof formatSavedConfig>[0];
}) {
  return {
    id: row.id,
    orderNo: row.orderNo,
    customerName: row.customerName,
    customerEmail: row.customerEmail,
    customerPhone: row.customerPhone,
    shippingCity: row.shippingCity,
    note: row.note,
    promoCode: row.promoCode,
    discountAmount: row.discountAmount,
    status: row.status,
    totalPrice: row.totalPrice,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    config: formatSavedConfig(row.savedConfig),
  };
}
