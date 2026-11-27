import { motion } from 'framer-motion';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Headphones,
  Loader2,
  MapPin,
  MessageSquarePlus,
  Star,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Footer } from '../components/Footer';
import { Navbar } from '../components/Navbar';
import { api, ApiClientError } from '../lib/api';
import type { ListeningAppointment, ProductReview } from '../types/api';

const LOUNGES = [
  {
    id: 'shanghai' as const,
    cityZh: '上海 · 安福路旗舰声学馆',
    cityEn: 'Shanghai · Anfu Rd Flagship',
    addressZh: '徐汇区安福路 288 号庭院独栋',
    addressEn: '288 Anfu Rd, Xuhui Courtyard Villa',
    roomSpec: 'RT60 0.24s · 18dB Noise Floor',
  },
  {
    id: 'beijing' as const,
    cityZh: '北京 · 三里屯建筑声学空间',
    cityEn: 'Beijing · Sanlitun Atelier',
    addressZh: '朝阳区三里屯太古里北区 N8',
    addressEn: 'Taikoo Li North N8, Chaoyang',
    roomSpec: 'RT60 0.26s · Roon Reference',
  },
  {
    id: 'tokyo' as const,
    cityZh: '东京 · 青山表参道听音室',
    cityEn: 'Tokyo · Aoyama Listening Room',
    addressZh: 'Minami-Aoyama 5-Chome, Minato-ku',
    addressEn: 'Minami-Aoyama 5-Chome, Minato-ku',
    roomSpec: 'RT60 0.22s · Vinyl + Hi-Res',
  },
  {
    id: 'copenhagen' as const,
    cityZh: '哥本哈根 · 北欧声学实验室',
    cityEn: 'Copenhagen · Nordic Sound Lab',
    addressZh: 'Bredgade 45, 1260 København K',
    addressEn: 'Bredgade 45, 1260 København K',
    roomSpec: 'Anechoic Reference Chamber',
  },
];

const TIME_SLOTS = ['11:00 - 12:00', '13:30 - 14:30', '15:00 - 16:00', '17:00 - 18:00', '19:30 - 20:30'];

export function ExperiencePage() {
  const { i18n } = useTranslation();
  const isZh = i18n.language === 'zh';

  // Booking form state
  const [loungeCity, setLoungeCity] = useState<'shanghai' | 'beijing' | 'tokyo' | 'copenhagen'>('shanghai');
  const [preferredDate, setPreferredDate] = useState('2026-12-08');
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[2]);
  const [productSlug, setProductSlug] = useState('aura-one');
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [musicGenre, setMusicGenre] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [confirmedPass, setConfirmedPass] = useState<ListeningAppointment | null>(null);

  // Reviews state
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'aura-one' | 'aura-monolith'>('all');
  const [showReviewForm, setShowReviewForm] = useState(false);

  const handleFillDemoGuest = () => {
    setGuestName('林致远');
    setGuestEmail('guest.demo@aura-audio.com');
    setGuestPhone('139-2218-6608');
    setMusicGenre('Classical / Jazz Vinyl');
  };
  const [reviewForm, setReviewForm] = useState({
    productSlug: 'aura-one',
    authorName: '',
    authorTitle: '',
    city: 'Shanghai',
    rating: 5,
    soundstageScore: 97,
    ancScore: 96,
    craftScore: 99,
    title: '',
    body: '',
  });
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    api.getReviews().then(setReviews).catch(() => {});
  }, []);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setBookingError(null);
    try {
      const created = await api.createAppointment({
        loungeCity,
        preferredDate,
        timeSlot,
        productSlug,
        guestName,
        guestEmail,
        guestPhone,
        musicGenre: musicGenre || undefined,
      });
      setConfirmedPass(created);
    } catch (err) {
      setBookingError(err instanceof ApiClientError ? err.message : 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      const created = await api.createReview(reviewForm);
      setReviews((prev) => [created, ...prev]);
      setShowReviewForm(false);
      setReviewForm((f) => ({ ...f, authorName: '', authorTitle: '', title: '', body: '' }));
    } finally {
      setSubmittingReview(false);
    }
  };

  const selectedLounge = LOUNGES.find((l) => l.id === loungeCity) || LOUNGES[0];

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F4F0] text-[#111214]">
      <Navbar theme="light" />

      <main className="mx-auto w-full max-w-7xl flex-1 px-6 pb-24 pt-32 lg:px-8">
        {/* Header */}
        <div className="max-w-3xl">
          <span className="font-mono-tech text-xs uppercase tracking-[0.22em] text-[#E04F2E]">
            PRIVATE ACOUSTIC LOUNGES & AUDIOPHILE REVIEWS
          </span>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-5xl">
            {isZh ? '全球私人声学试听空间' : 'Private Flagship Listening Lounges'}
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-[#111214]/65 sm:text-base">
            {isZh
              ? '预约 60 分钟 1 对 1 私密声学体验，由 AURA 驻场声学顾问为您现场对比不同阳极氧化实样与 Hi-Res 母带直推听感。'
              : 'Reserve a private 60-minute acoustic session with our resident sound curator. Audition lossless masters and inspect real anodized metal and lambskin samples in person.'}
          </p>
        </div>

        {/* Lounge Booking Grid */}
        <div className="mt-12 grid gap-8 lg:grid-cols-12">
          {/* Left: 4 Global Lounges */}
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-6">
            {LOUNGES.map((lounge) => {
              const active = lounge.id === loungeCity;
              return (
                <button
                  key={lounge.id}
                  type="button"
                  onClick={() => setLoungeCity(lounge.id)}
                  className={`flex flex-col justify-between rounded-[28px] border p-6 text-left transition-all ${
                    active
                      ? 'border-[#0D0E10] bg-[#0D0E10] text-[#F5F4F0] shadow-xl'
                      : 'border-[#111214]/10 bg-white text-[#111214] hover:border-[#111214]/35'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <MapPin className={`h-4 w-4 ${active ? 'text-[#E04F2E]' : 'text-[#8E9299]'}`} />
                      <span className="font-mono-tech text-[10px] uppercase tracking-wider opacity-60">
                        {lounge.id}
                      </span>
                    </div>
                    <h2 className="mt-4 font-display text-lg font-bold">
                      {isZh ? lounge.cityZh : lounge.cityEn}
                    </h2>
                    <p className="mt-1.5 text-xs opacity-70">
                      {isZh ? lounge.addressZh : lounge.addressEn}
                    </p>
                  </div>
                  <div className="mt-6 border-t border-current/10 pt-3 font-mono-tech text-[10px] text-[#E04F2E]">
                    {lounge.roomSpec}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Booking Form or VIP Pass Confirmation */}
          <div className="rounded-[32px] border border-[#111214]/10 bg-white p-6 shadow-sm sm:p-8 lg:col-span-6">
            {confirmedPass ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex h-full flex-col justify-between"
              >
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3.5 py-1 text-xs font-semibold text-emerald-800">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>{isZh ? '私人试听通行证已签发' : 'VIP Lounge Pass Issued'}</span>
                  </div>
                  <div className="mt-6 rounded-3xl bg-[#0D0E10] p-6 text-[#F5F4F0] shadow-2xl">
                    <div className="flex items-center justify-between">
                      <span className="font-display text-base font-bold tracking-[0.22em]">AURA LOUNGE</span>
                      <span className="font-mono-tech text-xs text-[#E04F2E]">
                        {confirmedPass.bookingNo}
                      </span>
                    </div>
                    <div className="mt-6 space-y-2.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-[#8E9299]">LOUNGE</span>
                        <span>{isZh ? selectedLounge.cityZh : selectedLounge.cityEn}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#8E9299]">DATE & SLOT</span>
                        <span className="font-mono-tech">
                          {confirmedPass.preferredDate} · {confirmedPass.timeSlot}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#8E9299]">GUEST</span>
                        <span>{confirmedPass.guestName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#8E9299]">HARDWARE</span>
                        <span className="uppercase">{confirmedPass.productSlug}</span>
                      </div>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmedPass(null)}
                  className="mt-6 w-full rounded-full border border-[#111214]/15 py-3 text-xs font-medium hover:bg-[#111214] hover:text-white"
                >
                  {isZh ? '预约其他场次' : 'Book Another Session'}
                </button>
              </motion.div>
            ) : (
              <form onSubmit={handleBook} className="space-y-4">
                <div className="flex items-center justify-between border-b border-[#111214]/10 pb-4">
                  <div>
                    <div className="font-mono-tech text-[10px] uppercase tracking-wider text-[#E04F2E]">
                      1-ON-1 PRIVATE AUDITION
                    </div>
                    <h3 className="mt-0.5 font-display text-lg font-bold">
                      {isZh ? selectedLounge.cityZh : selectedLounge.cityEn}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={handleFillDemoGuest}
                    className="rounded-full border border-[#E04F2E]/30 bg-[#E04F2E]/8 px-3 py-1.5 text-[11px] font-medium text-[#E04F2E] transition-colors hover:bg-[#E04F2E] hover:text-white"
                  >
                    {isZh ? '一键填入演示信息' : 'Fill Demo Guest'}
                  </button>
                </div>

                {bookingError && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
                    {bookingError}
                  </div>
                )}

                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-medium">
                      <Calendar className="h-3.5 w-3.5 text-[#8E9299]" />
                      {isZh ? '预约日期' : 'Date'}
                    </label>
                    <input
                      type="date"
                      required
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[#111214]/15 bg-[#F5F4F0] px-3.5 py-2.5 text-xs focus:border-[#E04F2E] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-medium">
                      <Clock className="h-3.5 w-3.5 text-[#8E9299]" />
                      {isZh ? '私享时段' : 'Time Slot'}
                    </label>
                    <select
                      value={timeSlot}
                      onChange={(e) => setTimeSlot(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[#111214]/15 bg-[#F5F4F0] px-3.5 py-2.5 font-mono-tech text-xs focus:border-[#E04F2E] focus:outline-none"
                    >
                      {TIME_SLOTS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-medium">
                      {isZh ? '重点试听型号' : 'Hardware Focus'}
                    </label>
                    <select
                      value={productSlug}
                      onChange={(e) => setProductSlug(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[#111214]/15 bg-[#F5F4F0] px-3.5 py-2.5 text-xs focus:border-[#E04F2E] focus:outline-none"
                    >
                      <option value="aura-one">AURA One (Headphones)</option>
                      <option value="aura-monolith">AURA Monolith (Speaker)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium">
                      {isZh ? '偏好曲风（选填）' : 'Preferred Genre (Optional)'}
                    </label>
                    <input
                      type="text"
                      value={musicGenre}
                      onChange={(e) => setMusicGenre(e.target.value)}
                      placeholder="Classical / Jazz / Vinyl"
                      className="mt-1.5 w-full rounded-xl border border-[#111214]/15 bg-[#F5F4F0] px-3.5 py-2.5 text-xs focus:border-[#E04F2E] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid gap-3.5 sm:grid-cols-3">
                  <input
                    type="text"
                    required
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder={isZh ? '您的姓名 *' : 'Full Name *'}
                    className="rounded-xl border border-[#111214]/15 bg-[#F5F4F0] px-3.5 py-2.5 text-xs focus:border-[#E04F2E] focus:outline-none"
                  />
                  <input
                    type="email"
                    required
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    placeholder={isZh ? '电子邮箱 *' : 'Email *'}
                    className="rounded-xl border border-[#111214]/15 bg-[#F5F4F0] px-3.5 py-2.5 text-xs focus:border-[#E04F2E] focus:outline-none"
                  />
                  <input
                    type="tel"
                    required
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    placeholder={isZh ? '联系电话 *' : 'Phone *'}
                    className="rounded-xl border border-[#111214]/15 bg-[#F5F4F0] px-3.5 py-2.5 text-xs focus:border-[#E04F2E] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#E04F2E] py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#c94122] disabled:opacity-50"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{isZh ? '确认预约并签发 VIP 试听通行证' : 'Confirm Private Lounge Pass'}</span>
                </button>
              </form>
            )}
          </div>
        </div>

        {/* VERIFIED AUDIOPHILE REVIEWS SECTION */}
        <section className="mt-24 border-t border-[#111214]/10 pt-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="font-mono-tech text-xs uppercase tracking-[0.22em] text-[#E04F2E]">
                VERIFIED ACOUSTIC CRITICS
              </span>
              <h2 className="mt-2 font-display text-3xl font-bold">
                {isZh ? '声学工程师与藏家真实听感评测' : 'Verified Audiophile Listening Reports'}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(['all', 'aura-one', 'aura-monolith'] as const).map((rf) => (
                <button
                  key={rf}
                  type="button"
                  onClick={() => setReviewFilter(rf)}
                  className={`rounded-full px-3.5 py-2 text-xs font-medium transition-colors ${
                    reviewFilter === rf
                      ? 'bg-[#0D0E10] text-white'
                      : 'border border-[#111214]/15 bg-white text-[#111214]/75 hover:border-[#111214]/40'
                  }`}
                >
                  {rf === 'all' ? (isZh ? '全部型号' : 'All Models') : rf === 'aura-one' ? 'AURA One' : 'AURA Monolith'}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setShowReviewForm((v) => !v)}
                className="inline-flex items-center gap-2 rounded-full bg-[#E04F2E] px-5 py-2 text-xs font-medium text-white hover:bg-[#c94122]"
              >
                <MessageSquarePlus className="h-4 w-4" />
                <span>{isZh ? '撰写我的听感报告' : 'Submit Report'}</span>
              </button>
            </div>
          </div>

          {showReviewForm && (
            <form
              onSubmit={handleSubmitReview}
              className="mt-6 grid gap-4 rounded-3xl border border-[#111214]/12 bg-white p-6 shadow-sm sm:grid-cols-2"
            >
              <input
                type="text"
                required
                placeholder={isZh ? '您的姓名 / 署名 *' : 'Your Name *'}
                value={reviewForm.authorName}
                onChange={(e) => setReviewForm((f) => ({ ...f, authorName: e.target.value }))}
                className="rounded-xl border border-[#111214]/15 bg-[#F5F4F0] px-4 py-2.5 text-xs"
              />
              <input
                type="text"
                required
                placeholder={isZh ? '身份头衔（如：录音师 / 建筑师）*' : 'Role / Title *'}
                value={reviewForm.authorTitle}
                onChange={(e) => setReviewForm((f) => ({ ...f, authorTitle: e.target.value }))}
                className="rounded-xl border border-[#111214]/15 bg-[#F5F4F0] px-4 py-2.5 text-xs"
              />
              <input
                type="text"
                required
                placeholder={isZh ? '评测标题 *' : 'Headline *'}
                value={reviewForm.title}
                onChange={(e) => setReviewForm((f) => ({ ...f, title: e.target.value }))}
                className="rounded-xl border border-[#111214]/15 bg-[#F5F4F0] px-4 py-2.5 text-xs sm:col-span-2"
              />
              <textarea
                rows={3}
                required
                placeholder={isZh ? '分享您对声场、降噪或金属工艺的真实体验... *' : 'Share your acoustic impressions... *'}
                value={reviewForm.body}
                onChange={(e) => setReviewForm((f) => ({ ...f, body: e.target.value }))}
                className="rounded-xl border border-[#111214]/15 bg-[#F5F4F0] px-4 py-2.5 text-xs sm:col-span-2"
              />
              <div className="sm:col-span-2 flex justify-end">
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="rounded-full bg-[#E04F2E] px-6 py-2.5 text-xs font-semibold text-white"
                >
                  {submittingReview ? '...' : isZh ? '发布评测' : 'Publish Report'}
                </button>
              </div>
            </form>
          )}

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {reviews
              .filter((r) => reviewFilter === 'all' || r.product?.slug === reviewFilter)
              .map((rev) => (
              <div
                key={rev.id}
                className="flex flex-col justify-between rounded-[28px] border border-[#111214]/10 bg-white p-6 shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-0.5 text-[#E04F2E]">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                      ))}
                    </div>
                    <span className="rounded-full bg-[#ECEAE3] px-2.5 py-0.5 font-mono-tech text-[10px]">
                      {rev.product?.slug?.toUpperCase() || 'AURA'}
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-base font-bold text-[#111214]">
                    {isZh ? rev.titleZh : rev.titleEn}
                  </h3>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#111214]/70">
                    {isZh ? rev.bodyZh : rev.bodyEn}
                  </p>
                </div>

                {/* Acoustic Score Breakdown Bars */}
                <div className="mt-6 space-y-2 border-t border-[#111214]/8 pt-4 font-mono-tech text-[10px]">
                  {[
                    { label: 'SOUNDSTAGE', val: rev.soundstageScore },
                    { label: 'ANC SILENCE', val: rev.ancScore },
                    { label: 'CNC CRAFT', val: rev.craftScore },
                  ].map((s) => (
                    <div key={s.label} className="flex items-center gap-2">
                      <span className="w-20 text-[#8E9299]">{s.label}</span>
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#ECEAE3]">
                        <div className="h-full bg-[#E04F2E]" style={{ width: `${s.val}%` }} />
                      </div>
                      <span className="w-6 text-right font-semibold">{s.val}</span>
                    </div>
                  ))}
                  <div className="pt-2 text-[11px] font-sans">
                    <strong className="text-[#111214]">{rev.authorName}</strong>
                    <span className="ml-2 text-[#8E9299]">{rev.authorTitle}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
