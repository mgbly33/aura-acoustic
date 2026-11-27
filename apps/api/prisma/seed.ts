import 'dotenv/config';
import { Prisma, PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const db = new PrismaClient();
const showcase = Boolean(process.env.NETLIFY_DB_URL);

async function seed(prisma: Prisma.TransactionClient) {
  console.log('Seeding AURA Acoustic 2.0 database...');

  // 1. Admin User
  const password = showcase ? process.env.AURA_ADMIN_PASSWORD : 'AuraAdmin2026!';
  if (!password || (showcase && (password.length < 16 || password === 'AuraAdmin2026!'))) {
    throw new Error('Set a private AURA_ADMIN_PASSWORD of at least 16 characters before initializing the showcase.');
  }
  const passwordHash = await bcrypt.hash(password, 10);
  await prisma.adminUser.upsert({
    where: { email: 'admin@aura-audio.com' },
    update: { passwordHash, name: 'AURA Chief Curator' },
    create: {
      email: 'admin@aura-audio.com',
      passwordHash,
      name: 'AURA Chief Curator',
    },
  });

  // 2. Flagship Product Models
  const auraOneSpecs = {
    driver: { zh: '40mm 定制纯铍振膜动圈单元', en: '40mm Custom Pure Beryllium Dynamic Driver' },
    anc: { zh: '48dB 混合自适应深度降噪 (8 麦克风阵列)', en: '48dB Hybrid Adaptive ANC (8-Mic Array)' },
    battery: { zh: '60 小时连续续航 / 快充 10 分钟听 6 小时', en: '60h Playback / 10-Min Fast Charge for 6h' },
    frequency: { zh: '4 Hz – 48,000 Hz (Hi-Res 无损认证)', en: '4 Hz – 48,000 Hz (Hi-Res Lossless)' },
    connectivity: { zh: 'Bluetooth 5.4 · aptX Adaptive · USB-C 32bit/384kHz DAC', en: 'Bluetooth 5.4 · aptX Adaptive · USB-C 32bit/384kHz DAC' },
    materials: { zh: '航空级 6061 阳极氧化铝 · 苯胺小羊皮 · 声学微孔钛网', en: 'Aerospace 6061 Anodized Aluminum · Aniline Lambskin · Acoustic Mesh' },
    weight: { zh: '312g 精密配重零压感头梁', en: '312g Balanced Zero-Pressure Architecture' },
  };

  const auraMonolithSpecs = {
    driver: { zh: '360° 全向三分频声学阵列 (165mm 长冲程低音 + 3x 铝镁中音 + 3x 丝膜高音)', en: '360° Omnidirectional 3-Way Array (165mm Woofer + 3x Mid + 3x Silk Tweeter)' },
    anc: { zh: '空间声场实时房间声学校准 (RoomSense AI)', en: 'Real-Time RoomSense AI Acoustic Calibration' },
    battery: { zh: '240W Class-D 独立功放驱动 / 交流直驱', en: '240W Discrete Class-D Amplification / AC Powered' },
    frequency: { zh: '26 Hz – 42,000 Hz (±1.5dB 基准响应)', en: '26 Hz – 42,000 Hz (±1.5dB Reference Response)' },
    connectivity: { zh: 'Wi-Fi 6 · AirPlay 2 · Roon Ready · 光纤 / 平衡 XLR', en: 'Wi-Fi 6 · AirPlay 2 · Roon Ready · Optical / Balanced XLR' },
    materials: { zh: '整块 CNC 铣削铝合金机身 · Kvadrat 声学织物 · 实心阳极底座', en: 'Monoblock CNC Aluminum Chassis · Kvadrat Acoustic Weave · Solid Base' },
    weight: { zh: '4.8kg 高阻尼无谐振建筑声学体', en: '4.8kg High-Damping Resonance-Free Architecture' },
  };

  const auraOne = await prisma.productModel.upsert({
    where: { slug: 'aura-one' },
    update: {
      nameZh: 'AURA One 旗舰头戴耳机',
      nameEn: 'AURA One Spatial Headphones',
      basePrice: 3699,
      descriptionZh: '以建筑声学精度雕琢的个人聆听剧场。40mm 纯铍振膜配合 48dB 自适应降噪与航空级阳极氧化铝腔体，让每一丝空气振动忠实还原。',
      descriptionEn: 'A personal acoustic theater sculpted with architectural precision. 40mm pure beryllium drivers meet 48dB adaptive ANC in a CNC anodized aluminum enclosure.',
      specsJson: JSON.stringify(auraOneSpecs),
    },
    create: {
      slug: 'aura-one',
      nameZh: 'AURA One 旗舰头戴耳机',
      nameEn: 'AURA One Spatial Headphones',
      basePrice: 3699,
      descriptionZh: '以建筑声学精度雕琢的个人聆听剧场。40mm 纯铍振膜配合 48dB 自适应降噪与航空级阳极氧化铝腔体，让每一丝空气振动忠实还原。',
      descriptionEn: 'A personal acoustic theater sculpted with architectural precision. 40mm pure beryllium drivers meet 48dB adaptive ANC in a CNC anodized aluminum enclosure.',
      specsJson: JSON.stringify(auraOneSpecs),
    },
  });

  const auraMonolith = await prisma.productModel.upsert({
    where: { slug: 'aura-monolith' },
    update: {
      nameZh: 'AURA Monolith 全向雕塑音箱',
      nameEn: 'AURA Monolith Acoustic Sculpture',
      basePrice: 6499,
      descriptionZh: '献给当代极简空间的 360° 全向声学雕塑。整块 CNC 金属柱体融合丹麦精织声学面料与 RoomSense 空间校准，重塑居所的声场边界。',
      descriptionEn: 'A 360° omnidirectional acoustic sculpture crafted for architectural spaces. Monoblock CNC aluminum meets Kvadrat weave and RoomSense calibration.',
      specsJson: JSON.stringify(auraMonolithSpecs),
    },
    create: {
      slug: 'aura-monolith',
      nameZh: 'AURA Monolith 全向雕塑音箱',
      nameEn: 'AURA Monolith Acoustic Sculpture',
      basePrice: 6499,
      descriptionZh: '献给当代极简空间的 360° 全向声学雕塑。整块 CNC 金属柱体融合丹麦精织声学面料与 RoomSense 空间校准，重塑居所的声场边界。',
      descriptionEn: 'A 360° omnidirectional acoustic sculpture crafted for architectural spaces. Monoblock CNC aluminum meets Kvadrat weave and RoomSense calibration.',
      specsJson: JSON.stringify(auraMonolithSpecs),
    },
  });

  // 3. Product Options (including editions!)
  const sharedFinishes = [
    { category: 'finish', code: 'titanium-mist', labelZh: '钛雾银', labelEn: 'Titanium Mist', hexColor: '#D4D8DF', metalness: 0.86, roughness: 0.22, priceDelta: 0, inStock: true, sortOrder: 1 },
    { category: 'finish', code: 'obsidian-black', labelZh: '曜石黑', labelEn: 'Obsidian Black', hexColor: '#2B2E35', metalness: 0.80, roughness: 0.28, priceDelta: 0, inStock: true, sortOrder: 2 },
    { category: 'finish', code: 'sage-moss', labelZh: '鼠尾草绿', labelEn: 'Sage Moss', hexColor: '#8B9C8D', metalness: 0.74, roughness: 0.30, priceDelta: 200, inStock: true, sortOrder: 3 },
    { category: 'finish', code: 'warm-terracotta', labelZh: '暖陶铜', labelEn: 'Warm Terracotta', hexColor: '#C87858', metalness: 0.84, roughness: 0.24, priceDelta: 300, inStock: true, sortOrder: 4 },
    { category: 'finish', code: 'champagne-gold', labelZh: '香槟浅金', labelEn: 'Champagne Gold', hexColor: '#D5C2A5', metalness: 0.88, roughness: 0.22, priceDelta: 400, inStock: true, sortOrder: 5 },
  ];

  const oneCushions = [
    { category: 'cushion', code: 'lambskin-charcoal', labelZh: '苯胺小羊皮 · 深炭', labelEn: 'Aniline Lambskin · Charcoal', hexColor: '#2C2E34', metalness: 0.05, roughness: 0.76, priceDelta: 0, inStock: true, sortOrder: 1 },
    { category: 'cushion', code: 'lambskin-sand', labelZh: '苯胺小羊皮 · 暖沙', labelEn: 'Aniline Lambskin · Warm Sand', hexColor: '#D4C3AE', metalness: 0.05, roughness: 0.74, priceDelta: 200, inStock: true, sortOrder: 2 },
    { category: 'cushion', code: 'lambskin-cognac', labelZh: '苯胺小羊皮 · 干邑棕', labelEn: 'Aniline Lambskin · Cognac', hexColor: '#8A5236', metalness: 0.06, roughness: 0.70, priceDelta: 280, inStock: true, sortOrder: 3 },
    { category: 'cushion', code: 'kvadrat-weave', labelZh: 'Kvadrat 声学精织面料', labelEn: 'Kvadrat Acoustic Weave', hexColor: '#767B83', metalness: 0.02, roughness: 0.90, priceDelta: 350, inStock: true, sortOrder: 4 },
  ];

  const monolithGrilles = [
    { category: 'cushion', code: 'kvadrat-graphite', labelZh: 'Kvadrat 精织声学网罩 · 石墨灰', labelEn: 'Kvadrat Acoustic Grille · Graphite', hexColor: '#363940', metalness: 0.04, roughness: 0.88, priceDelta: 0, inStock: true, sortOrder: 1 },
    { category: 'cushion', code: 'kvadrat-oatmeal', labelZh: 'Kvadrat 精织声学网罩 · 燕麦白', labelEn: 'Kvadrat Acoustic Grille · Oatmeal', hexColor: '#DDD6CB', metalness: 0.04, roughness: 0.86, priceDelta: 280, inStock: true, sortOrder: 2 },
    { category: 'cushion', code: 'walnut-lamella', labelZh: '北美熏蒸胡桃木声学格栅', labelEn: 'Smoked Walnut Acoustic Lamella', hexColor: '#6E4F3A', metalness: 0.08, roughness: 0.68, priceDelta: 580, inStock: true, sortOrder: 3 },
  ];

  const oneAccessories = [
    { category: 'accessory', code: 'balanced-cable', labelZh: '4.4mm 平衡单晶铜发烧线', labelEn: '4.4mm Balanced OCC Cable', hexColor: '#3A3D45', metalness: 0.6, roughness: 0.4, priceDelta: 499, inStock: true, sortOrder: 1 },
    { category: 'accessory', code: 'magnetic-stand', labelZh: '磁吸阳极氧化铝合金底座', labelEn: 'Magnetic Anodized Aluminum Stand', hexColor: '#B8BDC6', metalness: 0.85, roughness: 0.25, priceDelta: 699, inStock: true, sortOrder: 2 },
    { category: 'accessory', code: 'leather-case', labelZh: '定制全粒面皮质便携盒', labelEn: 'Bespoke Full-Grain Leather Case', hexColor: '#4A3830', metalness: 0.1, roughness: 0.72, priceDelta: 599, inStock: true, sortOrder: 3 },
    { category: 'accessory', code: 'dac-dongle', labelZh: 'AURA 32bit 参考级便携解码耳放', labelEn: 'AURA 32bit Reference USB-C DAC', hexColor: '#2B2E35', metalness: 0.9, roughness: 0.2, priceDelta: 799, inStock: true, sortOrder: 4 },
  ];

  const monolithAccessories = [
    { category: 'accessory', code: 'xlr-interconnect', labelZh: '双屏蔽平衡 XLR 发烧信号线', labelEn: 'Shielded Balanced XLR Interconnect', hexColor: '#2D3037', metalness: 0.7, roughness: 0.35, priceDelta: 599, inStock: true, sortOrder: 1 },
    { category: 'accessory', code: 'isolation-plinth', labelZh: 'CNC 钛灰减震声学隔离底座', labelEn: 'CNC Titanium Isolation Plinth', hexColor: '#9EA3AC', metalness: 0.88, roughness: 0.22, priceDelta: 899, inStock: true, sortOrder: 2 },
    { category: 'accessory', code: 'remote-puck', labelZh: '无级阻尼铝制无线旋钮控制器', labelEn: 'Machined Aluminum Wireless Dial', hexColor: '#D4D8DF', metalness: 0.9, roughness: 0.2, priceDelta: 799, inStock: true, sortOrder: 3 },
  ];

  for (const opt of [...sharedFinishes, ...oneCushions, ...oneAccessories]) {
    await prisma.productOption.upsert({
      where: {
        productId_category_code: {
          productId: auraOne.id,
          category: opt.category,
          code: opt.code,
        },
      },
      update: opt,
      create: { ...opt, productId: auraOne.id },
    });
  }

  for (const opt of [...sharedFinishes, ...monolithGrilles, ...monolithAccessories]) {
    await prisma.productOption.upsert({
      where: {
        productId_category_code: {
          productId: auraMonolith.id,
          category: opt.category,
          code: opt.code,
        },
      },
      update: opt,
      create: { ...opt, productId: auraMonolith.id },
    });
  }

  // 4. VIP Promo Codes
  const promoCodes = [
    {
      code: 'AURA2026',
      labelZh: '2026 旗舰首发礼遇 · 立减 ¥300',
      labelEn: '2026 Flagship Launch Privilege · ¥300 Off',
      discountAmount: 300,
      minOrderAmount: 3000,
      active: true,
    },
    {
      code: 'VIPSTUDIO',
      labelZh: '私享黑卡定制礼券 · 立减 ¥500',
      labelEn: 'Private Studio VIP Credit · ¥500 Off',
      discountAmount: 500,
      minOrderAmount: 4500,
      active: true,
    },
  ];

  for (const promo of promoCodes) {
    await prisma.promoCode.upsert({
      where: { code: promo.code },
      update: promo,
      create: promo,
    });
  }

  // 5. Saved Configs (Curated Public Community Gallery Builds)
  const now = new Date();
  const daysAgo = (d: number) => new Date(now.getTime() - d * 24 * 60 * 60 * 1000);

  const savedConfigsData = [
    {
      shareCode: 'AUR-7K9P',
      productId: auraOne.id,
      selectedJson: JSON.stringify({
        finish: 'titanium-mist',
        cushion: 'lambskin-charcoal',
        accessories: ['magnetic-stand'],
      }),
      engravingText: 'STUDIO 01',
      engravingFont: 'mono',
      creatorName: 'M. Lindqvist · Copenhagen',
      isPublic: true,
      upvotes: 142,
      totalPrice: 3699 + 699,
      createdAt: daysAgo(6),
    },
    {
      shareCode: 'AUR-3M2X',
      productId: auraOne.id,
      selectedJson: JSON.stringify({
        finish: 'warm-terracotta',
        cushion: 'lambskin-sand',
        accessories: ['balanced-cable', 'leather-case'],
      }),
      engravingText: 'LIN.CHEN',
      engravingFont: 'serif',
      creatorName: '林辰 · 上海静安',
      isPublic: true,
      upvotes: 118,
      totalPrice: 3699 + 300 + 200 + 499 + 599,
      createdAt: daysAgo(5),
    },
    {
      shareCode: 'AUR-9V4Q',
      productId: auraMonolith.id,
      selectedJson: JSON.stringify({
        finish: 'obsidian-black',
        cushion: 'walnut-lamella',
        accessories: ['remote-puck'],
      }),
      engravingText: 'ATELIER SH',
      engravingFont: 'sans',
      creatorName: '周序言 · 建筑声学室',
      isPublic: true,
      upvotes: 96,
      totalPrice: 6499 + 580 + 799,
      createdAt: daysAgo(4),
    },
    {
      shareCode: 'AUR-5R8T',
      productId: auraOne.id,
      selectedJson: JSON.stringify({
        finish: 'sage-moss',
        cushion: 'kvadrat-weave',
        accessories: ['leather-case'],
      }),
      engravingText: 'NORDIC AIR',
      engravingFont: 'mono',
      creatorName: 'Sora Takahashi · Tokyo',
      isPublic: true,
      upvotes: 84,
      totalPrice: 3699 + 200 + 350 + 599,
      createdAt: daysAgo(2),
    },
    {
      shareCode: 'AUR-2C6N',
      productId: auraMonolith.id,
      selectedJson: JSON.stringify({
        finish: 'champagne-gold',
        cushion: 'kvadrat-oatmeal',
        accessories: ['isolation-plinth', 'remote-puck'],
      }),
      engravingText: 'K.SATO',
      engravingFont: 'serif',
      creatorName: 'Kenji Sato · Aoyama',
      isPublic: true,
      upvotes: 109,
      totalPrice: 6499 + 400 + 280 + 899 + 799,
      createdAt: daysAgo(1),
    },
    {
      shareCode: 'AUR-8W4L',
      productId: auraOne.id,
      selectedJson: JSON.stringify({
        finish: 'champagne-gold',
        cushion: 'lambskin-cognac',
        accessories: ['magnetic-stand', 'dac-dongle'],
      }),
      engravingText: 'OPUS NO.9',
      engravingFont: 'serif',
      creatorName: 'Claire Moreau · Paris',
      isPublic: true,
      upvotes: 131,
      totalPrice: 3699 + 400 + 280 + 699 + 799,
      createdAt: daysAgo(1),
    },
  ];

  const configMap: Record<string, { id: string; totalPrice: number }> = {};
  for (const cfg of savedConfigsData) {
    const saved = await prisma.savedConfig.upsert({
      where: { shareCode: cfg.shareCode },
      update: {
        selectedJson: cfg.selectedJson,
        engravingText: cfg.engravingText,
        engravingFont: cfg.engravingFont,
        creatorName: cfg.creatorName,
        isPublic: cfg.isPublic,
        upvotes: cfg.upvotes,
        totalPrice: cfg.totalPrice,
      },
      create: cfg,
    });
    configMap[cfg.shareCode] = { id: saved.id, totalPrice: saved.totalPrice };
  }

  // 6. Reservations
  const reservationsData = [
    {
      orderNo: 'RES-20261127-001',
      shareCode: 'AUR-7K9P',
      customerName: '陈明远',
      customerEmail: 'demo@aura-audio.com',
      customerPhone: '138-0013-8001',
      shippingCity: '上海 · 静安区',
      note: '请附带独立校准频率响应曲线证书',
      status: 'PRODUCTION',
      createdAt: daysAgo(5),
    },
    {
      orderNo: 'RES-20261127-002',
      shareCode: 'AUR-3M2X',
      customerName: 'Elena Vance',
      customerEmail: 'elena.vance@designlab.io',
      customerPhone: '+86 139-2201-4410',
      shippingCity: '北京 · 朝阳区',
      note: 'Gift wrapping requested',
      status: 'SHIPPED',
      createdAt: daysAgo(5),
    },
    {
      orderNo: 'RES-20261127-003',
      shareCode: 'AUR-9V4Q',
      customerName: '周序言',
      customerEmail: 'zhou.xuyan@atelier.cn',
      customerPhone: '136-8842-9102',
      shippingCity: '杭州 · 西湖区',
      note: '工作室试听室摆件，希望顺丰保价配送',
      status: 'PRODUCTION',
      createdAt: daysAgo(4),
    },
    {
      orderNo: 'RES-20261127-004',
      shareCode: 'AUR-5R8T',
      customerName: '林清和',
      customerEmail: 'lin.qinghe@studio.co',
      customerPhone: '135-6670-3321',
      shippingCity: '深圳 · 南山区',
      note: null,
      status: 'PENDING',
      createdAt: daysAgo(3),
    },
    {
      orderNo: 'RES-20261127-005',
      shareCode: 'AUR-2C6N',
      customerName: 'Kenji Sato',
      customerEmail: 'k.sato@monolith.jp',
      customerPhone: '+86 186-0192-7743',
      shippingCity: '上海 · 徐汇区',
      note: 'Deliver on weekdays before 18:00',
      status: 'SHIPPED',
      createdAt: daysAgo(2),
    },
    {
      orderNo: 'RES-20261127-006',
      shareCode: 'AUR-7K9P',
      customerName: '陆知行',
      customerEmail: 'lu.zhixing@arch.cn',
      customerPhone: '137-9012-5580',
      shippingCity: '成都 · 锦江区',
      note: '激光镌刻请采用居中对齐',
      status: 'PENDING',
      createdAt: daysAgo(2),
    },
    {
      orderNo: 'RES-20261127-007',
      shareCode: 'AUR-8W4L',
      customerName: '苏婉宁',
      customerEmail: 'su.wanning@media.cn',
      customerPhone: '150-3310-8941',
      shippingCity: '广州 · 天河区',
      note: null,
      status: 'SHIPPED',
      createdAt: daysAgo(1),
    },
    {
      orderNo: 'RES-20261127-008',
      shareCode: 'AUR-3M2X',
      customerName: 'Marcus Reid',
      customerEmail: 'm.reid@soundcraft.co',
      customerPhone: '+86 185-4421-9038',
      shippingCity: '苏州 · 工业园区',
      note: 'Cancelled to upgrade to AURA Monolith',
      status: 'CANCELLED',
      createdAt: daysAgo(1),
    },
  ];

  for (const res of showcase ? [] : reservationsData) {
    const cfg = configMap[res.shareCode];
    await prisma.reservation.upsert({
      where: { orderNo: res.orderNo },
      update: {
        status: res.status,
        totalPrice: cfg.totalPrice,
      },
      create: {
        orderNo: res.orderNo,
        savedConfigId: cfg.id,
        customerName: res.customerName,
        customerEmail: res.customerEmail,
        customerPhone: res.customerPhone,
        shippingCity: res.shippingCity,
        note: res.note,
        status: res.status,
        totalPrice: cfg.totalPrice,
        createdAt: res.createdAt,
      },
    });
  }

  // 7. Verified Audiophile Reviews
  const existingReviews = await prisma.productReview.count();
  if (existingReviews === 0) {
    await prisma.productReview.createMany({
      data: [
        {
          productId: auraOne.id,
          authorName: '沈砚声',
          authorTitle: '母带混音工程师 · 柏林 / 上海',
          city: 'Shanghai',
          rating: 5,
          soundstageScore: 98,
          ancScore: 97,
          craftScore: 99,
          titleZh: '无线降噪耳机里罕见的纯铍振膜瞬态解析',
          titleEn: 'Rare Pure-Beryllium Transient Speed in a Wireless ANC Flagship',
          bodyZh:
            '在长途洲际航班上开启 48dB 自适应降噪后，低频引擎轰鸣几乎瞬间退场，但弦乐泛音与大厅空气感丝毫没有发闷。CNC 阳极氧化铝转轴的阻尼手感完全对标瑞士精密仪器。',
          bodyEn:
            'At 35,000ft the 48dB adaptive ANC erases turbine rumble without suffocating string harmonics. The CNC hinge damping feels closer to a Swiss horological piece than consumer electronics.',
          verified: true,
        },
        {
          productId: auraOne.id,
          authorName: 'Henrik Lindholm',
          authorTitle: 'Industrial Architect · Studio Nord',
          city: 'Copenhagen',
          rating: 5,
          soundstageScore: 96,
          ancScore: 95,
          craftScore: 100,
          titleZh: '暖陶铜与暖沙小羊皮：值得摆在建筑模型旁的声学器物',
          titleEn: 'Warm Terracotta & Sand Lambskin: Architectural Sculpture You Wear',
          bodyZh:
            '在 3D 工坊定制的暖陶铜配激光镌刻铭牌，实物色泽比渲染图更具矿石温润感。连续佩戴 5 小时审图依然零压头感。',
          bodyEn:
            'Commissioned Warm Terracotta with custom laser engraving in 3D Studio—the bead-blasted anodized finish carries a quiet mineral warmth in natural daylight.',
          verified: true,
        },
        {
          productId: auraMonolith.id,
          authorName: '顾知遥',
          authorTitle: '独立画廊主理人',
          city: 'Beijing',
          rating: 5,
          soundstageScore: 99,
          ancScore: 96,
          craftScore: 99,
          titleZh: '胡桃木格栅与 360° 声场让 80㎡ 展厅拥有皇帝位',
          titleEn: 'Smoked Walnut Lamella & 360° Stage Fill an 80m² Gallery Effortlessly',
          bodyZh:
            'RoomSense 校准完成只需 20 秒，无论站在空间哪个角落，大提琴低频下潜与人声结像都惊人地均匀自然。',
          bodyEn:
            'RoomSense room calibration finished in 20 seconds—cello weight and vocal imaging stay remarkably holographic no matter where guests stand.',
          verified: true,
        },
      ],
    });
  }

  // 8. Private Listening Lounge Appointments
  const appointments = [
    {
      bookingNo: 'APT-20261127-01',
      loungeCity: 'shanghai',
      preferredDate: '2026-12-03',
      timeSlot: '15:00 - 16:00',
      productSlug: 'aura-one',
      guestName: '宋知微',
      guestEmail: 'song.zhiwei@archstudio.cn',
      guestPhone: '138-1620-8891',
      musicGenre: 'Classical / Mahler Symphony',
      status: 'CONFIRMED',
    },
    {
      bookingNo: 'APT-20261127-02',
      loungeCity: 'tokyo',
      preferredDate: '2026-12-05',
      timeSlot: '17:00 - 18:00',
      productSlug: 'aura-monolith',
      guestName: 'Haruto Watanabe',
      guestEmail: 'h.watanabe@aoyama-design.jp',
      guestPhone: '+81 90-3321-8812',
      musicGenre: 'Ambient / Ryuichi Sakamoto',
      status: 'CONFIRMED',
    },
    {
      bookingNo: 'APT-20261127-03',
      loungeCity: 'beijing',
      preferredDate: '2026-12-01',
      timeSlot: '13:30 - 14:30',
      productSlug: 'aura-one',
      guestName: '陆闻声',
      guestEmail: 'lu.wensheng@filmscore.cn',
      guestPhone: '139-1002-7745',
      musicGenre: 'Film Score / Hans Zimmer',
      status: 'COMPLETED',
    },
  ];

  for (const apt of showcase ? [] : appointments) {
    await prisma.listeningAppointment.upsert({
      where: { bookingNo: apt.bookingNo },
      update: { status: apt.status },
      create: apt,
    });
  }

  // 9. Default Site Settings (CMS)
  const defaultSettings = [
    {
      key: 'announcement',
      valueJson: JSON.stringify({
        zh: '2026 冬季限定「香槟浅金 / 暖陶铜」批次开放预订 · 输入优惠码 AURA2026 立减 ¥300',
        en: '2026 Winter Batch "Champagne Gold / Warm Terracotta" Now Open · Code AURA2026 for ¥300 Off',
        active: true,
      }),
    },
    {
      key: 'hero',
      valueJson: JSON.stringify({
        eyebrowZh: 'ARCHITECTURAL ACOUSTICS · 2026 旗舰声学典藏',
        eyebrowEn: 'ARCHITECTURAL ACOUSTICS · 2026 FLAGSHIP EDITION',
        titleZh: '以建筑精度，雕琢寂静与声场',
        titleEn: 'Sculpting Silence with Architectural Precision',
        subtitleZh:
          '40mm 纯铍振膜、48dB 自适应混合降噪与 5 轴 CNC 航空级阳极氧化铝腔体。在 AURA Studio 实时透视内部结构，定制您的专属声学器物。',
        subtitleEn:
          '40mm pure beryllium drivers, 48dB adaptive hybrid ANC, and 5-axis CNC aerospace aluminum. Inspect exploded internals and commission yours in AURA Studio.',
        launchCountdown: '2026-12-31T23:59:59+08:00',
      }),
    },
    {
      key: 'delivery',
      valueJson: JSON.stringify({
        standardLeadZh: '5–7 个工作日定制排产发货',
        standardLeadEn: '5–7 business days bespoke assembly',
        engravedLeadZh: '7–10 个工作日含激光镌刻与声学复测',
        engravedLeadEn: '7–10 business days with laser engraving & calibration',
      }),
    },
  ];

  for (const setting of defaultSettings) {
    await prisma.siteSetting.upsert({
      where: { key: setting.key },
      update: { valueJson: setting.valueJson },
      create: setting,
    });
  }

  console.log('Seed 2.0 completed successfully.');
}

async function main() {
  if (!showcase) return seed(db);
  await db.$transaction(async (tx) => {
    const tables = Prisma.dmmf.datamodel.models.map(model => Prisma.raw(`"${model.dbName ?? model.name}"`));
    await tx.$executeRaw`LOCK TABLE ${Prisma.join(tables)} IN EXCLUSIVE MODE`;
    for (const table of tables) {
      const rows = await tx.$queryRaw<{ populated: boolean }[]>`SELECT EXISTS (SELECT FROM ${table}) AS populated`;
      if (rows[0].populated) throw new Error('Showcase initialization requires an empty database.');
    }
    await seed(tx);
  }, { timeout: 120000 });
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
