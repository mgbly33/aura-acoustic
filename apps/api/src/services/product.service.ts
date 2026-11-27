import { prisma } from '../lib/prisma.js';
import { AppError } from '../lib/response.js';
import type { UpdateOptionInput } from '../schemas/api.schemas.js';

function formatProduct(product: {
  id: string;
  slug: string;
  nameZh: string;
  nameEn: string;
  basePrice: number;
  descriptionZh: string;
  descriptionEn: string;
  specsJson: string;
  createdAt: Date;
  options: Array<{
    id: string;
    productId: string;
    category: string;
    code: string;
    labelZh: string;
    labelEn: string;
    hexColor: string | null;
    metalness: number | null;
    roughness: number | null;
    priceDelta: number;
    inStock: boolean;
    sortOrder: number;
  }>;
}) {
  const grouped = {
    finish: product.options.filter((o) => o.category === 'finish'),
    cushion: product.options.filter((o) => o.category === 'cushion'),
    accessory: product.options.filter((o) => o.category === 'accessory'),
    edition: product.options.filter((o) => o.category === 'edition'),
  };

  let specs: Record<string, { zh: string; en: string }> = {};
  try {
    specs = JSON.parse(product.specsJson);
  } catch {
    specs = {};
  }

  return {
    id: product.id,
    slug: product.slug,
    nameZh: product.nameZh,
    nameEn: product.nameEn,
    basePrice: product.basePrice,
    descriptionZh: product.descriptionZh,
    descriptionEn: product.descriptionEn,
    specs,
    options: product.options,
    groupedOptions: grouped,
    createdAt: product.createdAt,
  };
}

export async function listProducts() {
  const products = await prisma.productModel.findMany({
    include: {
      options: {
        orderBy: [{ category: 'asc' }, { sortOrder: 'asc' }],
      },
    },
    orderBy: { basePrice: 'asc' },
  });

  return products.map(formatProduct);
}

export async function getProductBySlug(slug: string) {
  const product = await prisma.productModel.findUnique({
    where: { slug },
    include: {
      options: {
        orderBy: [{ category: 'asc' }, { sortOrder: 'asc' }],
      },
    },
  });

  if (!product) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', `Product '${slug}' not found`);
  }

  return formatProduct(product);
}

export async function listAllOptionsForAdmin() {
  return prisma.productOption.findMany({
    include: {
      product: {
        select: { id: true, slug: true, nameZh: true, nameEn: true },
      },
    },
    orderBy: [{ productId: 'asc' }, { category: 'asc' }, { sortOrder: 'asc' }],
  });
}

export async function updateOption(id: string, input: UpdateOptionInput) {
  const existing = await prisma.productOption.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(404, 'OPTION_NOT_FOUND', 'Product option not found');
  }

  return prisma.productOption.update({
    where: { id },
    data: {
      ...(input.priceDelta !== undefined ? { priceDelta: input.priceDelta } : {}),
      ...(input.inStock !== undefined ? { inStock: input.inStock } : {}),
    },
    include: {
      product: {
        select: { id: true, slug: true, nameZh: true, nameEn: true },
      },
    },
  });
}
