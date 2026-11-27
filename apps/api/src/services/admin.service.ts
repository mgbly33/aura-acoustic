import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../lib/response.js';
import type { UpdateSettingsInput } from '../schemas/api.schemas.js';

export async function verifyAdminCredentials(email: string, password: string) {
  const admin = await prisma.adminUser.findUnique({
    where: { email: email.trim().toLowerCase() },
  });

  if (!admin) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  const passwordHash = admin.email === 'admin@aura-audio.com' && process.env.AURA_ADMIN_PASSWORD_HASH
    ? process.env.AURA_ADMIN_PASSWORD_HASH
    : admin.passwordHash;
  const valid = await bcrypt.compare(password, passwordHash);
  if (!valid) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  return {
    id: admin.id,
    email: admin.email,
    name: admin.name,
  };
}

export async function getAdminAnalytics() {
  const [reservations, savedConfigs, finishOptions] = await Promise.all([
    prisma.reservation.findMany({
      include: {
        savedConfig: true,
      },
    }),
    prisma.savedConfig.findMany({
      orderBy: { createdAt: 'asc' },
    }),
    prisma.productOption.findMany({
      where: { category: 'finish' },
    }),
  ]);

  const activeReservations = reservations.filter((r) => r.status !== 'CANCELLED');
  const totalRevenue = activeReservations.reduce((sum, r) => sum + r.totalPrice, 0);
  const activeOrderCount = activeReservations.length;
  const totalOrderCount = reservations.length;
  const savedConfigCount = savedConfigs.length;
  const averageOrderValue =
    activeOrderCount > 0 ? Math.round(totalRevenue / activeOrderCount) : 0;
  const conversionRate =
    savedConfigCount > 0
      ? Number(((activeOrderCount / savedConfigCount) * 100).toFixed(1))
      : 0;

  const statusBreakdown = {
    PENDING: reservations.filter((r) => r.status === 'PENDING').length,
    PRODUCTION: reservations.filter((r) => r.status === 'PRODUCTION').length,
    SHIPPED: reservations.filter((r) => r.status === 'SHIPPED').length,
    CANCELLED: reservations.filter((r) => r.status === 'CANCELLED').length,
  };

  // Finish popularity across saved configs + reservations
  const finishMeta = new Map<string, { labelZh: string; labelEn: string; hexColor: string }>();
  for (const opt of finishOptions) {
    if (!finishMeta.has(opt.code)) {
      finishMeta.set(opt.code, {
        labelZh: opt.labelZh,
        labelEn: opt.labelEn,
        hexColor: opt.hexColor ?? '#8E9299',
      });
    }
  }

  const finishCounts = new Map<string, number>();
  for (const cfg of savedConfigs) {
    try {
      const parsed = JSON.parse(cfg.selectedJson) as { finish?: string };
      if (parsed.finish) {
        finishCounts.set(parsed.finish, (finishCounts.get(parsed.finish) ?? 0) + 1);
      }
    } catch {
      // ignore malformed
    }
  }
  for (const res of activeReservations) {
    try {
      const parsed = JSON.parse(res.savedConfig.selectedJson) as { finish?: string };
      if (parsed.finish) {
        finishCounts.set(parsed.finish, (finishCounts.get(parsed.finish) ?? 0) + 1);
      }
    } catch {
      // ignore
    }
  }

  const topFinishes = Array.from(finishCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([code, count]) => {
      const meta = finishMeta.get(code);
      return {
        code,
        labelZh: meta?.labelZh ?? code,
        labelEn: meta?.labelEn ?? code,
        hexColor: meta?.hexColor ?? '#8E9299',
        count,
      };
    });

  // 7-day saved configs trend
  const today = new Date();
  const dailyTrend: Array<{ date: string; count: number }> = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today.getTime() - i * 24 * 60 * 60 * 1000);
    const key = d.toISOString().slice(0, 10);
    const count = savedConfigs.filter(
      (cfg) => cfg.createdAt.toISOString().slice(0, 10) === key
    ).length;
    dailyTrend.push({ date: key.slice(5), count });
  }

  return {
    totalRevenue,
    activeOrderCount,
    totalOrderCount,
    savedConfigCount,
    averageOrderValue,
    conversionRate,
    statusBreakdown,
    topFinishes,
    dailyTrend,
  };
}

export async function getPublicSettings() {
  const rows = await prisma.siteSetting.findMany();
  const result: Record<string, unknown> = {};

  for (const row of rows) {
    try {
      result[row.key] = JSON.parse(row.valueJson);
    } catch {
      result[row.key] = row.valueJson;
    }
  }

  return result;
}

export async function updateSiteSettings(input: UpdateSettingsInput) {
  const entries = Object.entries(input).filter(([, v]) => v !== undefined);

  for (const [key, val] of entries) {
    await prisma.siteSetting.upsert({
      where: { key },
      update: { valueJson: JSON.stringify(val) },
      create: { key, valueJson: JSON.stringify(val) },
    });
  }

  return getPublicSettings();
}
