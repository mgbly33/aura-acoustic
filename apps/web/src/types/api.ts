export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}

export interface LocalizedText {
  zh: string;
  en: string;
}

export type EngravingFont = 'mono' | 'serif' | 'sans';

export interface ProductOption {
  id: string;
  productId: string;
  category: 'finish' | 'cushion' | 'accessory' | 'edition' | string;
  code: string;
  labelZh: string;
  labelEn: string;
  hexColor: string | null;
  metalness: number | null;
  roughness: number | null;
  priceDelta: number;
  inStock: boolean;
  sortOrder: number;
  product?: {
    id: string;
    slug: string;
    nameZh: string;
    nameEn: string;
  };
}

export interface ProductModel {
  id: string;
  slug: string;
  nameZh: string;
  nameEn: string;
  basePrice: number;
  descriptionZh: string;
  descriptionEn: string;
  specs: Record<string, LocalizedText>;
  options: ProductOption[];
  groupedOptions: {
    finish: ProductOption[];
    cushion: ProductOption[];
    accessory: ProductOption[];
    edition: ProductOption[];
  };
  createdAt: string;
}

export interface SavedConfig {
  id: string;
  shareCode: string;
  productSlug: string;
  productNameZh: string;
  productNameEn: string;
  basePrice: number;
  selected: {
    finish: string;
    cushion: string;
    accessories: string[];
  };
  resolvedOptions: {
    finish: ProductOption | null;
    cushion: ProductOption | null;
    accessories: ProductOption[];
  };
  engravingText: string | null;
  engravingFont: EngravingFont;
  creatorName: string | null;
  isPublic: boolean;
  upvotes: number;
  totalPrice: number;
  createdAt: string;
}

export type ReservationStatus = 'PENDING' | 'PRODUCTION' | 'SHIPPED' | 'CANCELLED';

export interface Reservation {
  id: string;
  orderNo: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingCity: string;
  note: string | null;
  promoCode: string | null;
  discountAmount: number;
  status: ReservationStatus;
  totalPrice: number;
  createdAt: string;
  updatedAt: string;
  config: SavedConfig;
}

export interface PromoValidation {
  code: string;
  labelZh: string;
  labelEn: string;
  discountAmount: number;
  minOrderAmount: number;
}

export type AppointmentStatus = 'CONFIRMED' | 'COMPLETED' | 'CANCELLED';

export interface ListeningAppointment {
  id: string;
  bookingNo: string;
  loungeCity: 'shanghai' | 'beijing' | 'tokyo' | 'copenhagen' | string;
  preferredDate: string;
  timeSlot: string;
  productSlug: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  musicGenre: string | null;
  status: AppointmentStatus;
  createdAt: string;
}

export interface ProductReview {
  id: string;
  productId: string;
  authorName: string;
  authorTitle: string;
  city: string;
  rating: number;
  soundstageScore: number;
  ancScore: number;
  craftScore: number;
  titleZh: string;
  titleEn: string;
  bodyZh: string;
  bodyEn: string;
  verified: boolean;
  createdAt: string;
  product?: {
    slug: string;
    nameZh: string;
    nameEn: string;
  };
}

export interface SiteSettings {
  announcement?: {
    zh: string;
    en: string;
    active: boolean;
  };
  hero?: {
    eyebrowZh: string;
    eyebrowEn: string;
    titleZh: string;
    titleEn: string;
    subtitleZh: string;
    subtitleEn: string;
    launchCountdown?: string;
  };
  delivery?: {
    standardLeadZh: string;
    standardLeadEn: string;
    engravedLeadZh: string;
    engravedLeadEn: string;
  };
}

export interface AdminUser {
  id: string;
  email: string;
  name: string;
}

export interface AdminAnalytics {
  totalRevenue: number;
  activeOrderCount: number;
  totalOrderCount: number;
  savedConfigCount: number;
  averageOrderValue: number;
  conversionRate: number;
  statusBreakdown: Record<ReservationStatus, number>;
  topFinishes: Array<{
    code: string;
    labelZh: string;
    labelEn: string;
    hexColor: string;
    count: number;
  }>;
  dailyTrend: Array<{
    date: string;
    count: number;
  }>;
}
