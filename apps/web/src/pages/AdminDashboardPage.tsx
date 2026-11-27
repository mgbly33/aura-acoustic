import {
  BarChart3,
  CalendarClock,
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Layers,
  Loader2,
  LogOut,
  Package,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { toggleLanguage } from '../i18n';
import { api, getAdminToken, setAdminToken } from '../lib/api';
import type {
  AdminAnalytics,
  AdminUser,
  AppointmentStatus,
  ListeningAppointment,
  ProductOption,
  Reservation,
  ReservationStatus,
  SiteSettings,
} from '../types/api';

type AdminTab = 'overview' | 'reservations' | 'appointments' | 'catalog' | 'cms';

export function AdminDashboardPage() {
  const { t, i18n } = useTranslation();
  const isZh = i18n.language === 'zh';
  const navigate = useNavigate();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);

  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [appointments, setAppointments] = useState<ListeningAppointment[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [updatingAptId, setUpdatingAptId] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Reservation | null>(null);
  const [copiedSlip, setCopiedSlip] = useState(false);

  const [options, setOptions] = useState<ProductOption[]>([]);
  const [draftPrices, setDraftPrices] = useState<Record<string, number>>({});
  const [savedOptionId, setSavedOptionId] = useState<string | null>(null);

  const [cms, setCms] = useState<SiteSettings>({});
  const [savingCms, setSavingCms] = useState(false);
  const [cmsSavedBanner, setCmsSavedBanner] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const me = await api.adminMe();
      setAdmin(me);

      const [an, resList, aptList, optList, pubSettings] = await Promise.all([
        api.adminAnalytics(),
        api.adminListReservations({
          status: statusFilter,
          search: searchQuery || undefined,
          pageSize: 50,
        }),
        api.adminListAppointments(),
        api.adminListOptions(),
        api.getPublicSettings(),
      ]);

      setAnalytics(an);
      setReservations(resList.items);
      setAppointments(aptList);
      setOptions(optList);
      setDraftPrices(Object.fromEntries(optList.map((o) => [o.id, o.priceDelta])));
      setCms(pubSettings);
    } catch {
      setAdminToken(null);
      navigate('/admin/login', { replace: true });
    } finally {
      setLoading(false);
    }
  }, [navigate, statusFilter, searchQuery]);

  useEffect(() => {
    if (!getAdminToken()) {
      navigate('/admin/login', { replace: true });
      return;
    }
    loadAll();
  }, [loadAll, navigate]);

  const handleLogout = () => {
    setAdminToken(null);
    navigate('/admin/login', { replace: true });
  };

  const handleOrderStatusChange = async (id: string, nextStatus: ReservationStatus) => {
    setUpdatingOrderId(id);
    try {
      const updated = await api.adminUpdateReservationStatus(id, nextStatus);
      setReservations((prev) => prev.map((r) => (r.id === id ? updated : r)));
      const an = await api.adminAnalytics();
      setAnalytics(an);
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleAppointmentStatusChange = async (id: string, nextStatus: AppointmentStatus) => {
    setUpdatingAptId(id);
    try {
      const updated = await api.adminUpdateAppointmentStatus(id, nextStatus);
      setAppointments((prev) => prev.map((a) => (a.id === id ? updated : a)));
    } finally {
      setUpdatingAptId(null);
    }
  };

  const handleExportCsv = () => {
    const header = ['OrderNo', 'Customer', 'Email', 'City', 'Product', 'Finish', 'Engraving', 'Promo', 'Total', 'Status', 'CreatedAt'];
    const rows = reservations.map((r) => [
      r.orderNo,
      r.customerName,
      r.customerEmail,
      r.shippingCity,
      r.config.productSlug,
      r.config.selected.finish,
      r.config.engravingText || '',
      r.promoCode || '',
      String(r.totalPrice),
      r.status,
      new Date(r.createdAt).toISOString(),
    ]);
    const csv = [header, ...rows]
      .map((cols) => cols.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aura-reservations-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleToggleStock = async (opt: ProductOption) => {
    const updated = await api.adminUpdateOption(opt.id, { inStock: !opt.inStock });
    setOptions((prev) => prev.map((o) => (o.id === opt.id ? updated : o)));
    setSavedOptionId(opt.id);
    window.setTimeout(() => setSavedOptionId(null), 1800);
  };

  const handleSavePrice = async (opt: ProductOption) => {
    const nextPrice = Math.max(0, Number(draftPrices[opt.id] ?? opt.priceDelta));
    const updated = await api.adminUpdateOption(opt.id, { priceDelta: nextPrice });
    setOptions((prev) => prev.map((o) => (o.id === opt.id ? updated : o)));
    setSavedOptionId(opt.id);
    window.setTimeout(() => setSavedOptionId(null), 1800);
  };

  const handleSaveCms = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCms(true);
    try {
      const updated = await api.adminUpdateSettings(cms);
      setCms(updated);
      setCmsSavedBanner(true);
      window.setTimeout(() => setCmsSavedBanner(false), 3000);
    } finally {
      setSavingCms(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0D0E10] text-white">
        <Loader2 className="h-8 w-8 animate-spin text-[#E04F2E]" />
      </div>
    );
  }

  const maxFinishCount = Math.max(1, ...(analytics?.topFinishes.map((f) => f.count) || [1]));
  const maxDailyCount = Math.max(1, ...(analytics?.dailyTrend.map((d) => d.count) || [1]));

  return (
    <div className="min-h-screen bg-[#F5F4F0] text-[#111214]">
      {/* Top Executive Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0D0E10] text-[#F5F4F0]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E04F2E]/15 text-[#E04F2E]">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-base font-bold tracking-[0.2em]">AURA</span>
                <span className="rounded-full bg-white/10 px-2 py-0.5 font-mono-tech text-[10px] text-[#8E9299]">
                  OPS 2.0
                </span>
              </div>
              <div className="font-mono-tech text-[11px] text-[#8E9299]">
                {admin?.name} · {admin?.email}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              to="/studio"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-1.5 text-xs text-[#F5F4F0]/80 hover:border-white/40 hover:text-white"
            >
              <span>3D Studio</span>
              <ExternalLink className="h-3 w-3" />
            </Link>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-1.5 text-xs text-[#F5F4F0]/80 hover:border-white/40 hover:text-white"
            >
              <span>{t('admin.backHome')}</span>
            </Link>
            <button
              type="button"
              onClick={toggleLanguage}
              className="rounded-full border border-white/15 px-3 py-1.5 font-mono-tech text-[11px] text-[#F5F4F0]/80 hover:border-white/40"
            >
              {isZh ? '中 / EN' : 'EN / 中'}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-xs text-[#F5F4F0] hover:bg-[#E04F2E]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{t('admin.logout')}</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-6 pb-3 lg:px-8">
          {(
            [
              { key: 'overview', icon: BarChart3, label: t('admin.tabs.overview') },
              { key: 'reservations', icon: Package, label: t('admin.tabs.reservations') },
              {
                key: 'appointments',
                icon: CalendarClock,
                label: isZh ? `试听室预约 (${appointments.length})` : `Lounges (${appointments.length})`,
              },
              { key: 'catalog', icon: Layers, label: t('admin.tabs.catalog') },
              { key: 'cms', icon: FileText, label: t('admin.tabs.cms') },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[#E04F2E] text-white'
                    : 'text-[#F5F4F0]/65 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-10 lg:px-8">
        {/* TAB 1: OVERVIEW */}
        {tab === 'overview' && analytics && (
          <div className="space-y-8">
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-3xl border border-[#111214]/10 bg-white p-6 shadow-sm">
                <div className="font-mono-tech text-[11px] uppercase tracking-wider text-[#8E9299]">
                  {t('admin.kpi.revenue')}
                </div>
                <div className="mt-3 font-mono-tech text-3xl font-bold">
                  ¥{analytics.totalRevenue.toLocaleString()}
                </div>
                <div className="mt-2 font-mono-tech text-xs text-[#E04F2E]">
                  {t('admin.kpi.conversion')}: {analytics.conversionRate}%
                </div>
              </div>
              <div className="rounded-3xl border border-[#111214]/10 bg-white p-6 shadow-sm">
                <div className="font-mono-tech text-[11px] uppercase tracking-wider text-[#8E9299]">
                  {t('admin.kpi.orders')}
                </div>
                <div className="mt-3 font-mono-tech text-3xl font-bold">
                  {analytics.activeOrderCount}
                  <span className="ml-1.5 text-sm font-normal text-[#8E9299]">
                    / {analytics.totalOrderCount}
                  </span>
                </div>
                <div className="mt-2 font-mono-tech text-xs text-[#8E9299]">
                  PENDING {analytics.statusBreakdown.PENDING} · PROD{' '}
                  {analytics.statusBreakdown.PRODUCTION}
                </div>
              </div>
              <div className="rounded-3xl border border-[#111214]/10 bg-white p-6 shadow-sm">
                <div className="font-mono-tech text-[11px] uppercase tracking-wider text-[#8E9299]">
                  {t('admin.kpi.configs')}
                </div>
                <div className="mt-3 font-mono-tech text-3xl font-bold">
                  {analytics.savedConfigCount}
                </div>
                <div className="mt-2 font-mono-tech text-xs text-[#8E9299]">
                  PRIVATE LOUNGES: {appointments.length}
                </div>
              </div>
              <div className="rounded-3xl border border-[#111214]/10 bg-white p-6 shadow-sm">
                <div className="font-mono-tech text-[11px] uppercase tracking-wider text-[#8E9299]">
                  {t('admin.kpi.aov')}
                </div>
                <div className="mt-3 font-mono-tech text-3xl font-bold">
                  ¥{analytics.averageOrderValue.toLocaleString()}
                </div>
                <div className="mt-2 font-mono-tech text-xs text-emerald-700">
                  SHIPPED {analytics.statusBreakdown.SHIPPED}
                </div>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              <div className="rounded-3xl border border-[#111214]/10 bg-white p-6 shadow-sm lg:col-span-7">
                <h2 className="font-display text-lg font-bold">{t('admin.charts.topFinishes')}</h2>
                <div className="mt-6 space-y-5">
                  {analytics.topFinishes.map((item) => {
                    const pct = Math.round((item.count / maxFinishCount) * 100);
                    return (
                      <div key={item.code}>
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2.5">
                            <span
                              className="h-4 w-4 rounded-full border border-[#111214]/20"
                              style={{ backgroundColor: item.hexColor }}
                            />
                            <span className="font-medium">
                              {isZh ? item.labelZh : item.labelEn}
                            </span>
                          </div>
                          <span className="font-mono-tech font-semibold">{item.count}</span>
                        </div>
                        <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#ECEAE3]">
                          <div
                            className="h-full rounded-full transition-all duration-700"
                            style={{ width: `${Math.max(8, pct)}%`, backgroundColor: item.hexColor }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-3xl border border-[#111214]/10 bg-[#0D0E10] p-6 text-[#F5F4F0] shadow-sm lg:col-span-5">
                <h2 className="font-display text-lg font-bold">{t('admin.charts.dailyTrend')}</h2>
                <div className="mt-8 flex h-44 items-end justify-between gap-3">
                  {analytics.dailyTrend.map((day) => {
                    const hPct = Math.round((day.count / maxDailyCount) * 100);
                    return (
                      <div key={day.date} className="flex flex-1 flex-col items-center gap-2">
                        <span className="font-mono-tech text-[11px] text-[#E04F2E]">
                          {day.count}
                        </span>
                        <div className="flex h-32 w-full items-end rounded-xl bg-white/5 p-1">
                          <div
                            className="w-full rounded-lg bg-[#E04F2E] transition-all duration-500"
                            style={{ height: `${Math.max(10, hPct)}%` }}
                          />
                        </div>
                        <span className="font-mono-tech text-[10px] text-[#8E9299]">
                          {day.date}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: RESERVATIONS + CSV EXPORT */}
        {tab === 'reservations' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="relative min-w-[240px] flex-1">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E9299]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('admin.orders.searchPlaceholder')}
                  className="w-full rounded-full border border-[#111214]/12 bg-white py-2.5 pl-11 pr-4 text-xs focus:border-[#E04F2E] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(['ALL', 'PENDING', 'PRODUCTION', 'SHIPPED', 'CANCELLED'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`rounded-full px-3.5 py-1.5 font-mono-tech text-[11px] transition-colors ${
                      statusFilter === st
                        ? 'bg-[#0D0E10] text-white'
                        : 'border border-[#111214]/12 bg-white text-[#111214]/70 hover:border-[#111214]/35'
                    }`}
                  >
                    {st === 'ALL' ? t('admin.orders.allStatus') : st}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#E04F2E] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#c94122]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>CSV</span>
                </button>
                <button
                  type="button"
                  onClick={loadAll}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#111214]/12 bg-white hover:bg-[#ECEAE3]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-3xl border border-[#111214]/10 bg-white shadow-sm">
              <table className="w-full min-w-[900px] text-left text-xs">
                <thead className="border-b border-[#111214]/10 bg-[#ECEAE3]/60 font-mono-tech text-[10px] uppercase tracking-wider text-[#8E9299]">
                  <tr>
                    <th className="px-5 py-3.5">{t('admin.orders.colOrder')}</th>
                    <th className="px-5 py-3.5">{t('admin.orders.colCustomer')}</th>
                    <th className="px-5 py-3.5">{t('admin.orders.colConfig')}</th>
                    <th className="px-5 py-3.5">{t('admin.orders.colPrice')}</th>
                    <th className="px-5 py-3.5">{t('admin.orders.colStatus')}</th>
                    <th className="px-5 py-3.5">{t('admin.orders.colAction')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#111214]/8">
                  {reservations.map((order) => (
                    <tr key={order.id} className="hover:bg-[#F5F4F0]/50">
                      <td className="px-5 py-4 align-top">
                        <div className="font-mono-tech font-semibold">{order.orderNo}</div>
                        <div className="mt-1 font-mono-tech text-[10px] text-[#8E9299]">
                          {new Date(order.createdAt).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="px-5 py-4 align-top">
                        <div className="font-medium">{order.customerName}</div>
                        <div className="mt-0.5 text-[11px] text-[#8E9299]">
                          {order.customerEmail}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#111214]/65">
                          {order.shippingCity}
                        </div>
                      </td>
                      <td className="px-5 py-4 align-top">
                        <div className="font-medium">
                          {isZh ? order.config.productNameZh : order.config.productNameEn}
                        </div>
                        <div className="mt-1 text-[11px] text-[#111214]/70">
                          {order.config.resolvedOptions.finish
                            ? isZh
                              ? order.config.resolvedOptions.finish.labelZh
                              : order.config.resolvedOptions.finish.labelEn
                            : order.config.selected.finish}
                        </div>
                        {order.config.engravingText && (
                          <div className="mt-1 inline-block rounded bg-[#0D0E10] px-2 py-0.5 font-mono-tech text-[10px] text-[#E04F2E]">
                            ENGRAVE: {order.config.engravingText}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-4 align-top font-mono-tech font-semibold">
                        <div>¥{order.totalPrice.toLocaleString()}</div>
                        {order.promoCode && (
                          <div className="mt-0.5 text-[10px] text-emerald-700">
                            {order.promoCode} (-¥{order.discountAmount})
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-4 align-top">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 font-mono-tech text-[10px] font-semibold ${
                            order.status === 'SHIPPED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : order.status === 'PRODUCTION'
                                ? 'bg-amber-100 text-amber-800'
                                : order.status === 'CANCELLED'
                                  ? 'bg-red-100 text-red-700'
                                  : 'bg-[#ECEAE3] text-[#111214]'
                          }`}
                        >
                          {order.status}
                        </span>
                      </td>
                      <td className="px-5 py-4 align-top">
                        <div className="flex items-center gap-2">
                          <select
                            disabled={updatingOrderId === order.id}
                            value={order.status}
                            onChange={(e) =>
                              handleOrderStatusChange(
                                order.id,
                                e.target.value as ReservationStatus
                              )
                            }
                            className="rounded-xl border border-[#111214]/15 bg-[#F5F4F0] px-2.5 py-1.5 font-mono-tech text-[11px] focus:border-[#E04F2E] focus:outline-none"
                          >
                            <option value="PENDING">PENDING</option>
                            <option value="PRODUCTION">PRODUCTION</option>
                            <option value="SHIPPED">SHIPPED</option>
                            <option value="CANCELLED">CANCELLED</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedOrder(order);
                              setCopiedSlip(false);
                            }}
                            title={isZh ? '查看定制详情' : 'View Details'}
                            className="inline-flex items-center gap-1 rounded-xl border border-[#111214]/15 px-2.5 py-1.5 text-[11px] font-medium hover:bg-[#111214] hover:text-white"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>{isZh ? '详情' : 'View'}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: PRIVATE LOUNGE APPOINTMENTS */}
        {tab === 'appointments' && (
          <div className="overflow-x-auto rounded-3xl border border-[#111214]/10 bg-white shadow-sm">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead className="border-b border-[#111214]/10 bg-[#ECEAE3]/60 font-mono-tech text-[10px] uppercase tracking-wider text-[#8E9299]">
                <tr>
                  <th className="px-5 py-3.5">BOOKING NO</th>
                  <th className="px-5 py-3.5">LOUNGE & SLOT</th>
                  <th className="px-5 py-3.5">GUEST</th>
                  <th className="px-5 py-3.5">HARDWARE & GENRE</th>
                  <th className="px-5 py-3.5">STATUS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#111214]/8">
                {appointments.map((apt) => (
                  <tr key={apt.id} className="hover:bg-[#F5F4F0]/50">
                    <td className="px-5 py-4 font-mono-tech font-semibold">{apt.bookingNo}</td>
                    <td className="px-5 py-4">
                      <div className="font-semibold uppercase">{apt.loungeCity}</div>
                      <div className="mt-0.5 font-mono-tech text-[11px] text-[#8E9299]">
                        {apt.preferredDate} · {apt.timeSlot}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-medium">{apt.guestName}</div>
                      <div className="text-[11px] text-[#8E9299]">
                        {apt.guestEmail} · {apt.guestPhone}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-mono-tech uppercase">{apt.productSlug}</div>
                      <div className="text-[11px] text-[#8E9299]">{apt.musicGenre || '—'}</div>
                    </td>
                    <td className="px-5 py-4">
                      <select
                        disabled={updatingAptId === apt.id}
                        value={apt.status}
                        onChange={(e) =>
                          handleAppointmentStatusChange(
                            apt.id,
                            e.target.value as AppointmentStatus
                          )
                        }
                        className="rounded-xl border border-[#111214]/15 bg-[#F5F4F0] px-2.5 py-1.5 font-mono-tech text-[11px]"
                      >
                        <option value="CONFIRMED">CONFIRMED</option>
                        <option value="COMPLETED">COMPLETED</option>
                        <option value="CANCELLED">CANCELLED</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 4: SKU & STOCK CONTROL */}
        {tab === 'catalog' && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-[#E04F2E]/25 bg-[#E04F2E]/8 px-5 py-3.5 text-xs">
              {t('admin.catalog.hint')}
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {options.map((opt) => (
                <div
                  key={opt.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#111214]/10 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-center gap-3.5">
                    <span
                      className="h-9 w-9 shrink-0 rounded-full border border-[#111214]/20 shadow-inner"
                      style={{ backgroundColor: opt.hexColor || '#8E9299' }}
                    />
                    <div>
                      <span className="rounded bg-[#ECEAE3] px-1.5 py-0.5 font-mono-tech text-[10px] uppercase text-[#111214]/70">
                        {opt.product?.slug} · {opt.category}
                      </span>
                      <div className="mt-1 text-sm font-semibold">
                        {isZh ? opt.labelZh : opt.labelEn}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <div className="flex items-center rounded-xl border border-[#111214]/15 bg-[#F5F4F0] px-2.5 py-1.5">
                      <span className="font-mono-tech text-xs text-[#8E9299]">+¥</span>
                      <input
                        type="number"
                        min={0}
                        step={50}
                        value={draftPrices[opt.id] ?? opt.priceDelta}
                        onChange={(e) =>
                          setDraftPrices((prev) => ({
                            ...prev,
                            [opt.id]: Number(e.target.value),
                          }))
                        }
                        className="w-16 bg-transparent pl-1 font-mono-tech text-xs font-semibold focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSavePrice(opt)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#111214]/15 px-3 py-1.5 text-xs font-medium hover:bg-[#111214] hover:text-white"
                    >
                      {savedOptionId === opt.id ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Save className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {savedOptionId === opt.id
                          ? t('admin.catalog.saved')
                          : t('admin.catalog.save')}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleStock(opt)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        opt.inStock
                          ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                          : 'bg-red-100 text-red-700 hover:bg-red-200'
                      }`}
                    >
                      {opt.inStock ? t('admin.catalog.inStock') : t('admin.catalog.outOfStock')}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: STOREFRONT CMS */}
        {tab === 'cms' && (
          <form onSubmit={handleSaveCms} className="space-y-6">
            <div className="rounded-2xl border border-[#111214]/10 bg-white px-5 py-3.5 text-xs text-[#111214]/75">
              {t('admin.cms.hint')}
            </div>

            {cmsSavedBanner && (
              <div className="flex items-center gap-2 rounded-2xl border border-emerald-300 bg-emerald-50 px-5 py-3 text-xs font-medium text-emerald-800">
                <Check className="h-4 w-4" />
                <span>{t('admin.cms.savedMsg')}</span>
              </div>
            )}

            <div className="rounded-3xl border border-[#111214]/10 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold">
                  {t('admin.cms.announcementSection')}
                </h3>
                <label className="inline-flex items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={Boolean(cms.announcement?.active)}
                    onChange={(e) =>
                      setCms((prev) => ({
                        ...prev,
                        announcement: {
                          zh: prev.announcement?.zh || '',
                          en: prev.announcement?.en || '',
                          active: e.target.checked,
                        },
                      }))
                    }
                    className="h-4 w-4 accent-[#E04F2E]"
                  />
                  <span>{t('admin.cms.announcementActive')}</span>
                </label>
              </div>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <input
                  type="text"
                  value={cms.announcement?.zh || ''}
                  onChange={(e) =>
                    setCms((prev) => ({
                      ...prev,
                      announcement: {
                        zh: e.target.value,
                        en: prev.announcement?.en || '',
                        active: prev.announcement?.active ?? true,
                      },
                    }))
                  }
                  className="rounded-xl border border-[#111214]/15 bg-[#F5F4F0] px-4 py-2.5 text-sm"
                />
                <input
                  type="text"
                  value={cms.announcement?.en || ''}
                  onChange={(e) =>
                    setCms((prev) => ({
                      ...prev,
                      announcement: {
                        zh: prev.announcement?.zh || '',
                        en: e.target.value,
                        active: prev.announcement?.active ?? true,
                      },
                    }))
                  }
                  className="rounded-xl border border-[#111214]/15 bg-[#F5F4F0] px-4 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="rounded-3xl border border-[#111214]/10 bg-white p-6 shadow-sm">
              <h3 className="font-display text-base font-bold">{t('admin.cms.heroSection')}</h3>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <input
                  type="text"
                  value={cms.hero?.titleZh || ''}
                  onChange={(e) =>
                    setCms((prev) => ({
                      ...prev,
                      hero: {
                        eyebrowZh: prev.hero?.eyebrowZh || 'ARCHITECTURAL ACOUSTICS',
                        eyebrowEn: prev.hero?.eyebrowEn || 'ARCHITECTURAL ACOUSTICS',
                        titleZh: e.target.value,
                        titleEn: prev.hero?.titleEn || '',
                        subtitleZh: prev.hero?.subtitleZh || '',
                        subtitleEn: prev.hero?.subtitleEn || '',
                        launchCountdown: prev.hero?.launchCountdown,
                      },
                    }))
                  }
                  className="rounded-xl border border-[#111214]/15 bg-[#F5F4F0] px-4 py-2.5 text-sm"
                />
                <input
                  type="text"
                  value={cms.hero?.titleEn || ''}
                  onChange={(e) =>
                    setCms((prev) => ({
                      ...prev,
                      hero: {
                        eyebrowZh: prev.hero?.eyebrowZh || 'ARCHITECTURAL ACOUSTICS',
                        eyebrowEn: prev.hero?.eyebrowEn || 'ARCHITECTURAL ACOUSTICS',
                        titleZh: prev.hero?.titleZh || '',
                        titleEn: e.target.value,
                        subtitleZh: prev.hero?.subtitleZh || '',
                        subtitleEn: prev.hero?.subtitleEn || '',
                        launchCountdown: prev.hero?.launchCountdown,
                      },
                    }))
                  }
                  className="rounded-xl border border-[#111214]/15 bg-[#F5F4F0] px-4 py-2.5 text-sm"
                />
                <textarea
                  rows={3}
                  value={cms.hero?.subtitleZh || ''}
                  onChange={(e) =>
                    setCms((prev) => ({
                      ...prev,
                      hero: {
                        eyebrowZh: prev.hero?.eyebrowZh || 'ARCHITECTURAL ACOUSTICS',
                        eyebrowEn: prev.hero?.eyebrowEn || 'ARCHITECTURAL ACOUSTICS',
                        titleZh: prev.hero?.titleZh || '',
                        titleEn: prev.hero?.titleEn || '',
                        subtitleZh: e.target.value,
                        subtitleEn: prev.hero?.subtitleEn || '',
                        launchCountdown: prev.hero?.launchCountdown,
                      },
                    }))
                  }
                  className="rounded-xl border border-[#111214]/15 bg-[#F5F4F0] px-4 py-2.5 text-sm"
                />
                <textarea
                  rows={3}
                  value={cms.hero?.subtitleEn || ''}
                  onChange={(e) =>
                    setCms((prev) => ({
                      ...prev,
                      hero: {
                        eyebrowZh: prev.hero?.eyebrowZh || 'ARCHITECTURAL ACOUSTICS',
                        eyebrowEn: prev.hero?.eyebrowEn || 'ARCHITECTURAL ACOUSTICS',
                        titleZh: prev.hero?.titleZh || '',
                        titleEn: prev.hero?.titleEn || '',
                        subtitleZh: prev.hero?.subtitleZh || '',
                        subtitleEn: e.target.value,
                        launchCountdown: prev.hero?.launchCountdown,
                      },
                    }))
                  }
                  className="rounded-xl border border-[#111214]/15 bg-[#F5F4F0] px-4 py-2.5 text-sm"
                />
                <div className="md:col-span-2">
                  <label className="font-mono-tech text-[11px] text-[#8E9299]">
                    LAUNCH COUNTDOWN ISO (E.G. 2026-12-31T23:59:59+08:00)
                  </label>
                  <input
                    type="text"
                    value={cms.hero?.launchCountdown || ''}
                    onChange={(e) =>
                      setCms((prev) => ({
                        ...prev,
                        hero: {
                          eyebrowZh: prev.hero?.eyebrowZh || 'ARCHITECTURAL ACOUSTICS',
                          eyebrowEn: prev.hero?.eyebrowEn || 'ARCHITECTURAL ACOUSTICS',
                          titleZh: prev.hero?.titleZh || '',
                          titleEn: prev.hero?.titleEn || '',
                          subtitleZh: prev.hero?.subtitleZh || '',
                          subtitleEn: prev.hero?.subtitleEn || '',
                          launchCountdown: e.target.value,
                        },
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-[#111214]/15 bg-[#F5F4F0] px-4 py-2.5 font-mono-tech text-xs"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={savingCms}
              className="inline-flex items-center gap-2 rounded-full bg-[#E04F2E] px-7 py-3.5 text-sm font-semibold text-white hover:bg-[#c94122] disabled:opacity-50"
            >
              {savingCms ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              <span>{t('admin.cms.saveCms')}</span>
            </button>
          </form>
        )}
      </main>

      {/* ORDER DETAIL & PACKING SLIP MODAL */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setSelectedOrder(null)}
            className="absolute inset-0 bg-[#0D0E10]/70 backdrop-blur-sm"
          />
          <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-[28px] border border-[#111214]/15 bg-[#F5F4F0] shadow-2xl">
            <div className="flex items-start justify-between bg-[#0D0E10] px-6 py-5 text-[#F5F4F0]">
              <div>
                <div className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#E04F2E]">
                  BESPOKE FULFILLMENT SLIP
                </div>
                <h3 className="mt-1 font-mono-tech text-lg font-bold">
                  {selectedOrder.orderNo}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="rounded-full border border-white/20 p-1.5 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-6 text-xs">
              <div className="rounded-2xl border border-[#111214]/10 bg-white p-4">
                <div className="font-mono-tech text-[10px] uppercase text-[#8E9299]">
                  {isZh ? '客户与配送信息' : 'CLIENT & SHIPPING'}
                </div>
                <div className="mt-2 font-semibold text-[#111214]">
                  {selectedOrder.customerName} · {selectedOrder.customerPhone}
                </div>
                <div className="mt-0.5 text-[#111214]/70">{selectedOrder.customerEmail}</div>
                <div className="mt-0.5 text-[#111214]/70">{selectedOrder.shippingCity}</div>
                {selectedOrder.note && (
                  <div className="mt-2.5 rounded-xl bg-[#F5F4F0] p-2.5 text-[#111214]/80">
                    {isZh ? '备注：' : 'Note: '}
                    {selectedOrder.note}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-[#111214]/10 bg-white p-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono-tech text-[10px] uppercase text-[#8E9299]">
                    {isZh ? '硬件定制规格' : 'BESPOKE SPECIFICATION'}
                  </span>
                  <Link
                    to={`/studio?code=${selectedOrder.config.shareCode}`}
                    className="font-mono-tech text-[11px] font-semibold text-[#E04F2E] underline underline-offset-2"
                  >
                    3D: {selectedOrder.config.shareCode}
                  </Link>
                </div>
                <div className="mt-2 font-semibold text-[#111214]">
                  {isZh ? selectedOrder.config.productNameZh : selectedOrder.config.productNameEn}
                </div>
                <dl className="mt-3 space-y-1.5">
                  <div className="flex justify-between">
                    <dt className="text-[#8E9299]">FINISH</dt>
                    <dd>
                      {selectedOrder.config.resolvedOptions.finish
                        ? isZh
                          ? selectedOrder.config.resolvedOptions.finish.labelZh
                          : selectedOrder.config.resolvedOptions.finish.labelEn
                        : selectedOrder.config.selected.finish}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#8E9299]">MATERIAL</dt>
                    <dd>
                      {selectedOrder.config.resolvedOptions.cushion
                        ? isZh
                          ? selectedOrder.config.resolvedOptions.cushion.labelZh
                          : selectedOrder.config.resolvedOptions.cushion.labelEn
                        : selectedOrder.config.selected.cushion}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#8E9299]">ENGRAVING</dt>
                    <dd className="font-mono-tech text-[#E04F2E]">
                      {selectedOrder.config.engravingText
                        ? `${selectedOrder.config.engravingText} (${(selectedOrder.config.engravingFont || 'mono').toUpperCase()})`
                        : '—'}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#8E9299]">ACCESSORIES</dt>
                    <dd className="text-right">
                      {selectedOrder.config.resolvedOptions.accessories.length > 0
                        ? selectedOrder.config.resolvedOptions.accessories
                            .map((a) => (isZh ? a.labelZh : a.labelEn))
                            .join(', ')
                        : '—'}
                    </dd>
                  </div>
                  {selectedOrder.discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <dt>PROMO ({selectedOrder.promoCode})</dt>
                      <dd className="font-mono-tech">-¥{selectedOrder.discountAmount}</dd>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-[#111214]/10 pt-2 text-sm font-bold">
                    <dt>TOTAL</dt>
                    <dd className="font-mono-tech">¥{selectedOrder.totalPrice.toLocaleString()}</dd>
                  </div>
                </dl>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const slip = [
                      `Order: ${selectedOrder.orderNo} (${selectedOrder.status})`,
                      `Client: ${selectedOrder.customerName} | ${selectedOrder.customerPhone} | ${selectedOrder.shippingCity}`,
                      `Model: ${selectedOrder.config.productNameEn} (${selectedOrder.config.shareCode})`,
                      `Finish: ${selectedOrder.config.selected.finish} | Cushion: ${selectedOrder.config.selected.cushion}`,
                      `Engraving: ${selectedOrder.config.engravingText || 'None'}`,
                      `Total: ¥${selectedOrder.totalPrice}`,
                    ].join('\n');
                    navigator.clipboard?.writeText(slip).catch(() => {});
                    setCopiedSlip(true);
                    window.setTimeout(() => setCopiedSlip(false), 2000);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0D0E10] px-4 py-2 text-xs font-medium text-white hover:bg-[#E04F2E]"
                >
                  {copiedSlip ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>
                    {copiedSlip
                      ? isZh
                        ? '已复制发货单'
                        : 'Copied Slip'
                      : isZh
                        ? '复制发货清单'
                        : 'Copy Packing Slip'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
