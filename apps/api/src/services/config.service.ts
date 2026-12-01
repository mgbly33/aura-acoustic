import crypto from 'node:crypto';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../lib/response.js';
import type { CreateConfigInput } from '../schemas/api.schemas.js';

const SHARE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

function generateShareCode(isPublic: boolean): string {
  if (!isPublic) return `AUR-${crypto.randomBytes(16).toString('hex').toUpperCase()}`;
  const bytes = crypto.randomBytes(4);
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += SHARE_ALPHABET[bytes[i] % SHARE_ALPHABET.length];
  }
  return `AUR-${suffix}`;
}

export interface ParsedSelectedOptions {
  finish: string;
  cushion: string;
  accessories: string[];
}

export async function validateAndPriceConfig(input: CreateConfigInput) {
  const product = await prisma.productModel.findUnique({
    where: { slug: input.productSlug },
    include: { options: true },
  });

  if (!product) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', `Product '${input.productSlug}' not found`);
  }

  const finish = product.options.find(
    (o) => o.category === 'finish' && o.code === input.finishCode
  );
  if (!finish) {
    throw new AppError(400, 'INVALID_FINISH', `Finish '${input.finishCode}' is not valid for this product`);
  }
  if (!finish.inStock) {
    throw new AppError(409, 'OUT_OF_STOCK', `Finish '${finish.labelEn}' is currently out of stock`);
  }

  const cushion = product.options.find(
    (o) => o.category === 'cushion' && o.code === input.cushionCode
  );
  if (!cushion) {
    throw new AppError(400, 'INVALID_CUSHION', `Cushion/grille '${input.cushionCode}' is not valid for this product`);
  }
  if (!cushion.inStock) {
    throw new AppError(409, 'OUT_OF_STOCK', `Material '${cushion.labelEn}' is currently out of stock`);
  }

  const uniqueAccessoryCodes = Array.from(new Set(input.accessoryCodes));
  const selectedAccessories = uniqueAccessoryCodes.map((code) => {
    const acc = product.options.find((o) => o.category === 'accessory' && o.code === code);
    if (!acc) {
      throw new AppError(400, 'INVALID_ACCESSORY', `Accessory '${code}' is not valid for this product`);
    }
    if (!acc.inStock) {
      throw new AppError(409, 'OUT_OF_STOCK', `Accessory '${acc.labelEn}' is currently out of stock`);
    }
    return acc;
  });

  const accessoriesPrice = selectedAccessories.reduce((sum, item) => sum + item.priceDelta, 0);
  const totalPrice = product.basePrice + finish.priceDelta + cushion.priceDelta + accessoriesPrice;

  return {
    product,
    finish,
    cushion,
    accessories: selectedAccessories,
    totalPrice,
    selected: {
      finish: finish.code,
      cushion: cushion.code,
      accessories: selectedAccessories.map((a) => a.code),
    } satisfies ParsedSelectedOptions,
  };
}

export async function createSavedConfig(input: CreateConfigInput) {
  const priced = await validateAndPriceConfig(input);

  let shareCode = generateShareCode(input.isPublic);
  for (let attempt = 0; attempt < 5; attempt++) {
    const exists = await prisma.savedConfig.findUnique({ where: { shareCode } });
    if (!exists) break;
    shareCode = generateShareCode(input.isPublic);
  }

  const saved = await prisma.savedConfig.create({
    data: {
      shareCode,
      productId: priced.product.id,
      selectedJson: JSON.stringify(priced.selected),
      engravingText: input.engravingText ?? null,
      engravingFont: input.engravingFont ?? 'mono',
      creatorName: input.creatorName?.trim() || null,
      isPublic: Boolean(input.isPublic),
      totalPrice: priced.totalPrice,
    },
    include: {
      product: {
        include: {
          options: { orderBy: [{ category: 'asc' }, { sortOrder: 'asc' }] },
        },
      },
    },
  });

  return formatSavedConfig(saved);
}

export async function getSavedConfigByCode(shareCode: string) {
  const normalized = shareCode.trim().toUpperCase();
  const saved = await prisma.savedConfig.findUnique({
    where: { shareCode: normalized },
    include: {
      product: {
        include: {
          options: { orderBy: [{ category: 'asc' }, { sortOrder: 'asc' }] },
        },
      },
    },
  });

  if (!saved) {
    throw new AppError(404, 'CONFIG_NOT_FOUND', `Configuration '${normalized}' was not found`);
  }

  return formatSavedConfig(saved);
}

export function formatSavedConfig(saved: {
  id: string;
  shareCode: string;
  productId: string;
  selectedJson: string;
  engravingText: string | null;
  engravingFont: string;
  creatorName: string | null;
  isPublic: boolean;
  upvotes: number;
  totalPrice: number;
  createdAt: Date;
  product: {
    id: string;
    slug: string;
    nameZh: string;
    nameEn: string;
    basePrice: number;
    options: Array<{
      id: string;
      category: string;
      code: string;
      labelZh: string;
      labelEn: string;
      hexColor: string | null;
      metalness: number | null;
      roughness: number | null;
      priceDelta: number;
      inStock: boolean;
    }>;
  };
}) {
  let selected: ParsedSelectedOptions = { finish: '', cushion: '', accessories: [] };
  try {
    selected = JSON.parse(saved.selectedJson);
  } catch {
    // keep fallback
  }

  const finishOption = saved.product.options.find(
    (o) => o.category === 'finish' && o.code === selected.finish
  );
  const cushionOption = saved.product.options.find(
    (o) => o.category === 'cushion' && o.code === selected.cushion
  );
  const accessoryOptions = saved.product.options.filter(
    (o) => o.category === 'accessory' && selected.accessories.includes(o.code)
  );

  return {
    id: saved.id,
    shareCode: saved.shareCode,
    productSlug: saved.product.slug,
    productNameZh: saved.product.nameZh,
    productNameEn: saved.product.nameEn,
    basePrice: saved.product.basePrice,
    selected,
    resolvedOptions: {
      finish: finishOption ?? null,
      cushion: cushionOption ?? null,
      accessories: accessoryOptions,
    },
    engravingText: saved.engravingText,
    engravingFont: saved.engravingFont || 'mono',
    creatorName: saved.creatorName,
    isPublic: saved.isPublic,
    upvotes: saved.upvotes,
    totalPrice: saved.totalPrice,
    createdAt: saved.createdAt,
  };
}
