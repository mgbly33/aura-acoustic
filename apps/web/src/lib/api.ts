import type {
  AdminAnalytics,
  AdminUser,
  ApiResponse,
  AppointmentStatus,
  EngravingFont,
  ListeningAppointment,
  ProductModel,
  ProductOption,
  ProductReview,
  PromoValidation,
  Reservation,
  ReservationStatus,
  SavedConfig,
  SiteSettings,
} from '../types/api';

const TOKEN_KEY = 'aura_admin_token';

export function getAdminToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAdminToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export class ApiClientError extends Error {
  public readonly code: string;
  public readonly status: number;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
    this.name = 'ApiClientError';
  }
}

async function request<T>(path: string, init?: RequestInit & { auth?: boolean }): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (init?.auth) {
    const token = getAdminToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  const res = await fetch(path, { ...init, headers });
  const payload = (await res.json().catch(() => null)) as ApiResponse<T> | null;

  if (!res.ok || !payload?.success) {
    const code = payload?.error?.code || 'REQUEST_FAILED';
    const message = payload?.error?.message || `HTTP ${res.status}`;
    throw new ApiClientError(res.status, code, message);
  }

  return payload.data as T;
}

export const api = {
  // Public
  getProducts: () => request<ProductModel[]>('/api/products'),
  getProduct: (slug: string) => request<ProductModel>(`/api/products/${encodeURIComponent(slug)}`),
  getPublicSettings: () => request<SiteSettings>('/api/settings/public'),

  saveConfig: (body: {
    productSlug: string;
    finishCode: string;
    cushionCode: string;
    accessoryCodes: string[];
    engravingText?: string | null;
    engravingFont?: EngravingFont;
    creatorName?: string | null;
    isPublic?: boolean;
  }) =>
    request<SavedConfig>('/api/configs', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getConfigByCode: (shareCode: string) =>
    request<SavedConfig>(`/api/configs/${encodeURIComponent(shareCode)}`),

  getGallery: (product?: string) =>
    request<SavedConfig[]>(
      `/api/gallery${product && product !== 'all' ? `?product=${encodeURIComponent(product)}` : ''}`
    ),

  upvoteGallery: (shareCode: string) =>
    request<SavedConfig>(`/api/gallery/${encodeURIComponent(shareCode)}/upvote`, {
      method: 'POST',
    }),

  validatePromo: (code: string, orderAmount: number) =>
    request<PromoValidation>('/api/promos/validate', {
      method: 'POST',
      body: JSON.stringify({ code, orderAmount }),
    }),

  createReservation: (body: {
    shareCode?: string;
    promoCode?: string | null;
    config?: {
      productSlug: string;
      finishCode: string;
      cushionCode: string;
      accessoryCodes: string[];
      engravingText?: string | null;
      engravingFont?: EngravingFont;
    };
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    shippingCity: string;
    note?: string;
  }) =>
    request<Reservation>('/api/reservations', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  lookupReservation: (orderNo: string, email: string) =>
    request<Pick<Reservation, 'orderNo' | 'createdAt' | 'status'> & { product: { nameZh: string; nameEn: string } }>(
      '/api/reservations/lookup', { method: 'POST', body: JSON.stringify({ orderNo, email }), cache: 'no-store' }
    ),

  createAppointment: (body: {
    loungeCity: 'shanghai' | 'beijing' | 'tokyo' | 'copenhagen';
    preferredDate: string;
    timeSlot: string;
    productSlug: string;
    guestName: string;
    guestEmail: string;
    guestPhone: string;
    musicGenre?: string;
  }) =>
    request<ListeningAppointment>('/api/appointments', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getReviews: (product?: string) =>
    request<ProductReview[]>(
      `/api/reviews${product && product !== 'all' ? `?product=${encodeURIComponent(product)}` : ''}`
    ),

  createReview: (body: {
    productSlug: string;
    authorName: string;
    authorTitle: string;
    city: string;
    rating: number;
    soundstageScore: number;
    ancScore: number;
    craftScore: number;
    title: string;
    body: string;
  }) =>
    request<ProductReview>('/api/reviews', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  // Admin
  adminLogin: (email: string, password: string) =>
    request<{ token: string; admin: AdminUser }>('/api/admin/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  adminMe: () => request<AdminUser>('/api/admin/auth/me', { auth: true }),
  adminAnalytics: () => request<AdminAnalytics>('/api/admin/analytics', { auth: true }),

  adminListReservations: (params: {
    page?: number;
    pageSize?: number;
    status?: string;
    search?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params.page) qs.set('page', String(params.page));
    if (params.pageSize) qs.set('pageSize', String(params.pageSize));
    if (params.status && params.status !== 'ALL') qs.set('status', params.status);
    if (params.search) qs.set('search', params.search);
    return request<{
      items: Reservation[];
      pagination: { page: number; pageSize: number; total: number; totalPages: number };
    }>(`/api/admin/reservations?${qs.toString()}`, { auth: true });
  },

  adminUpdateReservationStatus: (id: string, status: ReservationStatus) =>
    request<Reservation>(`/api/admin/reservations/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify({ status }),
    }),

  adminListAppointments: () =>
    request<ListeningAppointment[]>('/api/admin/appointments', { auth: true }),

  adminUpdateAppointmentStatus: (id: string, status: AppointmentStatus) =>
    request<ListeningAppointment>(`/api/admin/appointments/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify({ status }),
    }),

  adminListOptions: () => request<ProductOption[]>('/api/admin/options', { auth: true }),

  adminUpdateOption: (id: string, body: { priceDelta?: number; inStock?: boolean }) =>
    request<ProductOption>(`/api/admin/options/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(body),
    }),

  adminUpdateSettings: (body: SiteSettings) =>
    request<SiteSettings>('/api/admin/settings', {
      method: 'PUT',
      auth: true,
      body: JSON.stringify(body),
    }),
};
