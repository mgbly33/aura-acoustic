import { z } from 'zod';

export const createConfigSchema = z.object({
  productSlug: z.string().min(1),
  finishCode: z.string().min(1),
  cushionCode: z.string().min(1),
  accessoryCodes: z.array(z.string()).max(10).default([]),
  engravingText: z
    .string()
    .trim()
    .max(16, 'Engraving text must be 16 characters or fewer')
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v.toUpperCase() : null)),
  engravingFont: z.enum(['mono', 'serif', 'sans']).default('mono'),
  creatorName: z.string().trim().max(48).optional().nullable(),
  isPublic: z.boolean().default(false),
});

export const createReservationSchema = z
  .object({
    shareCode: z.string().min(4).optional(),
    config: createConfigSchema.optional(),
    promoCode: z.string().trim().max(32).optional().nullable(),
    customerName: z.string().trim().min(2, 'Customer name is required').max(80),
    customerEmail: z.string().trim().email('Valid email address is required'),
    customerPhone: z.string().trim().min(6, 'Phone number is required').max(30),
    shippingCity: z.string().trim().min(2, 'Shipping city is required').max(100),
    note: z.string().trim().max(300).optional().nullable(),
  })
  .refine((data) => Boolean(data.shareCode || data.config), {
    message: 'Either shareCode or config must be provided',
  });

export const validatePromoSchema = z.object({
  code: z.string().trim().min(2).max(32),
  orderAmount: z.number().int().min(0),
});

export const createAppointmentSchema = z.object({
  loungeCity: z.enum(['shanghai', 'beijing', 'tokyo', 'copenhagen']),
  preferredDate: z.string().trim().min(8).max(20),
  timeSlot: z.string().trim().min(4).max(32),
  productSlug: z.string().trim().min(1),
  guestName: z.string().trim().min(2).max(80),
  guestEmail: z.string().trim().email(),
  guestPhone: z.string().trim().min(6).max(30),
  musicGenre: z.string().trim().max(120).optional().nullable(),
});

export const updateAppointmentStatusSchema = z.object({
  status: z.enum(['CONFIRMED', 'COMPLETED', 'CANCELLED']),
});

export const createReviewSchema = z.object({
  productSlug: z.string().trim().min(1),
  authorName: z.string().trim().min(2).max(60),
  authorTitle: z.string().trim().min(2).max(80),
  city: z.string().trim().min(2).max(60),
  rating: z.number().int().min(1).max(5).default(5),
  soundstageScore: z.number().int().min(70).max(100).default(96),
  ancScore: z.number().int().min(70).max(100).default(96),
  craftScore: z.number().int().min(70).max(100).default(98),
  title: z.string().trim().min(4).max(120),
  body: z.string().trim().min(10).max(600),
});

export const lookupReservationSchema = z.object({
  orderNo: z.string().trim().min(4),
  email: z.string().trim().email(),
});

export const adminLoginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(6),
});

export const adminReservationsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(['ALL', 'PENDING', 'PRODUCTION', 'SHIPPED', 'CANCELLED']).default('ALL'),
  search: z.string().trim().optional(),
});

export const updateReservationStatusSchema = z.object({
  status: z.enum(['PENDING', 'PRODUCTION', 'SHIPPED', 'CANCELLED']),
});

export const updateOptionSchema = z
  .object({
    priceDelta: z.number().int().min(0).max(50000).optional(),
    inStock: z.boolean().optional(),
  })
  .refine((data) => data.priceDelta !== undefined || data.inStock !== undefined, {
    message: 'Provide at least priceDelta or inStock',
  });

export const updateSettingsSchema = z.object({
  announcement: z
    .object({
      zh: z.string().trim().min(1).max(200),
      en: z.string().trim().min(1).max(200),
      active: z.boolean(),
    })
    .optional(),
  hero: z
    .object({
      eyebrowZh: z.string().trim().min(1).max(120),
      eyebrowEn: z.string().trim().min(1).max(120),
      titleZh: z.string().trim().min(1).max(120),
      titleEn: z.string().trim().min(1).max(120),
      subtitleZh: z.string().trim().min(1).max(300),
      subtitleEn: z.string().trim().min(1).max(300),
      launchCountdown: z.string().trim().optional(),
    })
    .optional(),
  delivery: z
    .object({
      standardLeadZh: z.string().trim().min(1).max(120),
      standardLeadEn: z.string().trim().min(1).max(120),
      engravedLeadZh: z.string().trim().min(1).max(120),
      engravedLeadEn: z.string().trim().min(1).max(120),
    })
    .optional(),
});

export type CreateConfigInput = z.infer<typeof createConfigSchema>;
export type CreateReservationInput = z.infer<typeof createReservationSchema>;
export type CreateAppointmentInput = z.infer<typeof createAppointmentSchema>;
export type CreateReviewInput = z.infer<typeof createReviewSchema>;
export type UpdateOptionInput = z.infer<typeof updateOptionSchema>;
export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;
