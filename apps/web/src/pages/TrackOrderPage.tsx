import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Clock,
  Cpu,
  Loader2,
  Search,
  Sparkles,
  Truck,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { Footer } from '../components/Footer';
import { Navbar } from '../components/Navbar';
import { api } from '../lib/api';

export function TrackOrderPage() {
  const { t, i18n } = useTranslation();
  const isZh = i18n.language === 'zh';
  const location = useLocation();
  const navigate = useNavigate();
  const [initial] = useState(() => {
    const legacy = new URLSearchParams(location.search);
    return { orderNo: String(location.state?.orderNo ?? legacy.get('orderNo') ?? ''),
      email: String(location.state?.email ?? legacy.get('email') ?? '') };
  });
  const [orderNo, setOrderNo] = useState(initial.orderNo);
  const [email, setEmail] = useState(initial.email);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Awaited<ReturnType<typeof api.lookupReservation>> | null>(null);

  const performLookup = useCallback(
    async (targetOrderNo: string, targetEmail: string) => {
      if (!targetOrderNo.trim() || !targetEmail.trim()) return;
      setLoading(true);
      setError(null);
      try {
        const res = await api.lookupReservation(targetOrderNo.trim(), targetEmail.trim());
        setResult(res);
      } catch {
        setResult(null);
        setError(t('track.notFound'));
      } finally {
        setLoading(false);
      }
    },
    [t]
  );

  useEffect(() => {
    if (location.search || location.state) navigate('/track', { replace: true, state: null });
  }, [location.search, location.state, navigate]);

  useEffect(() => {
    if (initial.orderNo && initial.email) void performLookup(initial.orderNo, initial.email);
  }, [initial, performLookup]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performLookup(orderNo, email);
  };

  const handleFillDemo = () => {
    const demoOrder = 'RES-20261127-001';
    const demoEmail = 'demo@aura-audio.com';
    setOrderNo(demoOrder);
    setEmail(demoEmail);
    performLookup(demoOrder, demoEmail);
  };

  const activeStageIndex =
    result?.status === 'SHIPPED'
      ? 3
      : result?.status === 'PRODUCTION'
        ? 2
        : result?.status === 'PENDING'
          ? 0
          : -1;

  const timelineSteps = [
    { key: 'pending', label: t('track.steps.pending'), icon: CheckCircle2 },
    { key: 'production', label: t('track.steps.production'), icon: Cpu },
    { key: 'calibration', label: t('track.steps.calibration'), icon: Sparkles },
    { key: 'shipped', label: t('track.steps.shipped'), icon: Truck },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F4F0] text-[#111214]">
      <Navbar theme="light" />

      <main className="mx-auto w-full max-w-4xl flex-1 px-6 pb-24 pt-32 lg:px-8">
        <div className="text-center">
          <span className="font-mono-tech text-xs uppercase tracking-[0.22em] text-[#E04F2E]">
            {t('track.tag')}
          </span>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-5xl">
            {t('track.title')}
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm text-[#111214]/65">{t('track.subtitle')}</p>
        </div>

        {/* Query Form Card */}
        <form
          onSubmit={handleSubmit}
          className="mt-10 rounded-3xl border border-[#111214]/10 bg-white p-6 shadow-sm sm:p-8"
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono-tech text-xs text-[#8E9299]">
              LIVE FACTORY FULFILLMENT LOOKUP
            </span>
            <button
              type="button"
              onClick={handleFillDemo}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E04F2E]/30 bg-[#E04F2E]/8 px-3.5 py-1.5 text-xs font-medium text-[#E04F2E] transition-colors hover:bg-[#E04F2E] hover:text-white"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{t('track.fillDemo')}</span>
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-[#111214]">
                {t('track.orderNoLabel')}
              </label>
              <input
                type="text"
                required
                value={orderNo}
                onChange={(e) => setOrderNo(e.target.value)}
                placeholder={t('track.orderNoPlaceholder')}
                className="mt-1.5 w-full rounded-2xl border border-[#111214]/15 bg-[#F5F4F0] px-4 py-3 font-mono-tech text-sm focus:border-[#E04F2E] focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-[#111214]">
                {t('track.emailLabel')}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t('track.emailPlaceholder')}
                className="mt-1.5 w-full rounded-2xl border border-[#111214]/15 bg-[#F5F4F0] px-4 py-3 text-sm focus:border-[#E04F2E] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#111214] px-6 py-3.5 text-sm font-medium text-white transition-colors hover:bg-[#E04F2E] disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            <span>{loading ? t('track.querying') : t('track.queryBtn')}</span>
          </button>

          {error && (
            <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
              {error}
            </div>
          )}
        </form>

        {/* Order Result Card */}
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="mt-8 overflow-hidden rounded-3xl border border-[#111214]/12 bg-[#111214] text-[#F5F4F0] shadow-2xl"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 p-6 sm:p-8">
              <div>
                <div className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[#8E9299]">
                  {result.orderNo}
                </div>
                <h2 className="mt-1 font-display text-2xl font-bold">
                  {isZh ? result.product.nameZh : result.product.nameEn}
                </h2>
              </div>

              <span
                className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium ${
                  result.status === 'CANCELLED'
                    ? 'bg-red-500/20 text-red-300'
                    : result.status === 'SHIPPED'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-[#E04F2E]/20 text-[#E04F2E]'
                }`}
              >
                {result.status === 'CANCELLED' ? (
                  <XCircle className="h-3.5 w-3.5" />
                ) : (
                  <Clock className="h-3.5 w-3.5" />
                )}
                <span>{t(`track.statuses.${result.status}`)}</span>
              </span>
            </div>

            {/* 4-Stage Architectural Progress Timeline */}
            {result.status !== 'CANCELLED' && (
              <div className="border-b border-white/10 px-6 py-8 sm:px-8">
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {timelineSteps.map((step, idx) => {
                    const Icon = step.icon;
                    const reached = idx <= activeStageIndex;
                    const current = idx === activeStageIndex;
                    return (
                      <div
                        key={step.key}
                        className={`rounded-2xl border p-4 transition-colors ${
                          current
                            ? 'border-[#E04F2E] bg-[#E04F2E]/12'
                            : reached
                              ? 'border-white/20 bg-white/[0.04]'
                              : 'border-white/8 bg-transparent opacity-45'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <Icon
                            className={`h-4 w-4 ${reached ? 'text-[#E04F2E]' : 'text-[#8E9299]'}`}
                          />
                          <span className="font-mono-tech text-[10px] text-[#8E9299]">
                            0{idx + 1}
                          </span>
                        </div>
                        <div className="mt-3 text-xs font-semibold text-white">{step.label}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <p className="p-6 text-xs">
              {t('track.placedAt')}{' '}
              <span className="font-mono-tech text-[#F5F4F0]/80">
                {new Date(result.createdAt).toLocaleString(i18n.language)}
              </span>
            </p>
          </motion.div>
        )}
      </main>

      <Footer />
    </div>
  );
}
