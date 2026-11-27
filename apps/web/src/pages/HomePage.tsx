import { motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  ChevronDown,
  Cpu,
  Heart,
  Layers,
  MapPin,
  Shield,
  Sparkles,
  Star,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { AcousticBlueprints } from '../components/AcousticBlueprints';
import { AcousticLab } from '../components/AcousticLab';
import { AcousticWaveCanvas } from '../components/AcousticWaveCanvas';
import { Footer } from '../components/Footer';
import { Navbar } from '../components/Navbar';
import { ThreeHardwareScene } from '../components/ThreeHardwareScene';
import { api } from '../lib/api';
import type { ProductModel, ProductReview, SavedConfig, SiteSettings } from '../types/api';

gsap.registerPlugin(ScrollTrigger);

function useCountdown(targetIso?: string) {
  const [left, setLeft] = useState({ days: 34, hours: 18, mins: 42, secs: 15 });

  useEffect(() => {
    const target = targetIso ? new Date(targetIso).getTime() : Date.now() + 30 * 86400000;
    const tick = () => {
      const diff = Math.max(0, target - Date.now());
      const days = Math.floor(diff / 86400000);
      const hours = Math.floor((diff % 86400000) / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      setLeft({ days, hours, mins, secs });
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [targetIso]);

  return left;
}

export function HomePage() {
  const { t, i18n } = useTranslation();
  const isZh = i18n.language === 'zh';
  const [products, setProducts] = useState<ProductModel[]>([]);
  const [gallery, setGallery] = useState<SavedConfig[]>([]);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [heroFinishIndex, setHeroFinishIndex] = useState(0);
  const [heroExploded, setHeroExploded] = useState(false);
  const narrativeRef = useRef<HTMLDivElement | null>(null);

  const heroFinishes = [
    { hex: '#D4D8DF', nameZh: '钛雾银', nameEn: 'Titanium Mist', metalness: 0.86, roughness: 0.22 },
    { hex: '#D5C2A5', nameZh: '香槟浅金', nameEn: 'Champagne Gold', metalness: 0.88, roughness: 0.22 },
    { hex: '#C87858', nameZh: '暖陶铜', nameEn: 'Warm Terracotta', metalness: 0.84, roughness: 0.24 },
    { hex: '#8B9C8D', nameZh: '鼠尾草绿', nameEn: 'Sage Moss', metalness: 0.74, roughness: 0.3 },
    { hex: '#2B2E35', nameZh: '曜石黑', nameEn: 'Obsidian Black', metalness: 0.8, roughness: 0.28 },
  ];

  useEffect(() => {
    Promise.all([
      api.getProducts(),
      api.getPublicSettings(),
      api.getGallery(),
      api.getReviews(),
    ])
      .then(([prodList, pubSettings, galList, revList]) => {
        setProducts(prodList);
        setSettings(pubSettings);
        setGallery(galList.slice(0, 3));
        setReviews(revList.slice(0, 3));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.gsap-reveal').forEach((el) => {
        gsap.fromTo(
          el,
          { y: 32, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.85,
            ease: 'power3.out',
            scrollTrigger: { trigger: el, start: 'top 86%', once: true },
          }
        );
      });

      gsap.utils.toArray<HTMLElement>('.gsap-counter').forEach((el) => {
        const target = Number(el.dataset.target || '0');
        const decimals = Number(el.dataset.decimals || '0');
        const suffix = el.dataset.suffix || '';
        const obj = { val: 0 };
        gsap.to(obj, {
          val: target,
          duration: 1.4,
          ease: 'power2.out',
          scrollTrigger: { trigger: el, start: 'top 88%', once: true },
          onUpdate: () => {
            el.textContent = `${obj.val.toFixed(decimals)}${suffix}`;
          },
        });
      });
    }, narrativeRef);

    return () => ctx.revert();
  }, []);

  const countdown = useCountdown(settings?.hero?.launchCountdown);
  const heroEyebrow =
    (isZh ? settings?.hero?.eyebrowZh : settings?.hero?.eyebrowEn) || t('hero.eyebrowFallback');
  const heroTitle =
    (isZh ? settings?.hero?.titleZh : settings?.hero?.titleEn) || t('hero.titleFallback');
  const heroSubtitle =
    (isZh ? settings?.hero?.subtitleZh : settings?.hero?.subtitleEn) || t('hero.subtitleFallback');

  const activeHeroFinish = heroFinishes[heroFinishIndex];
  const specOrder = ['driver', 'anc', 'battery', 'frequency', 'connectivity', 'materials', 'weight'] as const;

  return (
    <div ref={narrativeRef} className="min-h-screen bg-[#F5F4F0] text-[#111214]">
      <Navbar theme="dark" />

      {/* MONUMENTAL EDITORIAL HERO THEATER */}
      <section className="aura-grid-dark relative flex min-h-screen flex-col justify-between overflow-hidden bg-[#0D0E10] pt-28 text-[#F5F4F0]">
        <AcousticWaveCanvas />

        {/* Architectural radial halo behind 3D sculpture */}
        <div
          className="pointer-events-none absolute right-[8%] top-[18%] h-[520px] w-[520px] rounded-full opacity-55 blur-[110px]"
          style={{
            background: `radial-gradient(circle, ${activeHeroFinish.hex}55 0%, rgba(224,79,46,0.18) 45%, transparent 72%)`,
          }}
        />

        <div className="relative z-10 mx-auto grid w-full max-w-[1440px] flex-1 items-center gap-10 px-6 py-10 lg:grid-cols-12 lg:px-8">
          {/* Left Editorial Typography */}
          <motion.div
            initial={{ opacity: 0, y: 26 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6"
          >
            <div className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-1.5 backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-[#E04F2E] animate-pulse" />
              <span className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#F5F4F0]/85">
                {heroEyebrow}
              </span>
            </div>

            <h1 className="mt-7 font-display text-4xl font-bold leading-[1.06] tracking-tight sm:text-6xl lg:text-[66px]">
              {heroTitle}
            </h1>

            <p className="mt-6 max-w-xl text-sm leading-relaxed text-[#F5F4F0]/68 sm:text-base">
              {heroSubtitle}
            </p>

            {/* Primary CTAs */}
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to="/studio"
                className="group inline-flex items-center gap-2.5 rounded-full bg-[#E04F2E] px-7 py-3.5 text-sm font-semibold text-white shadow-[0_14px_40px_rgba(224,79,46,0.4)] transition-all duration-300 hover:bg-[#c94122]"
              >
                <span>{t('hero.ctaPrimary')}</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
              <a
                href="#acoustic-lab"
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.04] px-6 py-3.5 text-sm font-medium text-[#F5F4F0] transition-colors hover:border-white/45 hover:bg-white/[0.09]"
              >
                <span>{t('hero.ctaSecondary')}</span>
              </a>
              <Link
                to="/experience"
                className="inline-flex items-center gap-1.5 px-3 py-2 font-mono-tech text-xs text-[#8E9299] transition-colors hover:text-white"
              >
                <MapPin className="h-3.5 w-3.5 text-[#E04F2E]" />
                <span>{isZh ? '预约私人试听室' : 'Book Lounge'}</span>
              </Link>
            </div>

            {/* Live Batch Countdown Ticker */}
            <div className="mt-9 inline-flex items-center gap-5 rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-3 backdrop-blur-md">
              <div className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#8E9299]">
                {isZh ? '2026 冬季限定批次截止' : 'WINTER BATCH CLOSES IN'}
              </div>
              <div className="flex items-center gap-3 font-mono-tech text-sm font-semibold text-white">
                <span>
                  {String(countdown.days).padStart(2, '0')}
                  <span className="ml-0.5 text-[10px] text-[#E04F2E]">D</span>
                </span>
                <span className="opacity-30">:</span>
                <span>
                  {String(countdown.hours).padStart(2, '0')}
                  <span className="ml-0.5 text-[10px] text-[#E04F2E]">H</span>
                </span>
                <span className="opacity-30">:</span>
                <span>
                  {String(countdown.mins).padStart(2, '0')}
                  <span className="ml-0.5 text-[10px] text-[#E04F2E]">M</span>
                </span>
                <span className="opacity-30">:</span>
                <span>
                  {String(countdown.secs).padStart(2, '0')}
                  <span className="ml-0.5 text-[10px] text-[#E04F2E]">S</span>
                </span>
              </div>
            </div>
          </motion.div>

          {/* Right: Rim-Lit 3D Sculpture with Live Exploded Toggle */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.0, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="relative lg:col-span-6"
          >
            <div className="relative h-[400px] w-full sm:h-[500px] lg:h-[560px]">
              <ThreeHardwareScene
                productSlug="aura-one"
                finishHex={activeHeroFinish.hex}
                finishMetalness={activeHeroFinish.metalness}
                finishRoughness={activeHeroFinish.roughness}
                cushionHex="#2C2E34"
                engravingText="AURA ONE"
                exploded={heroExploded ? 0.65 : 0}
                showHotspots={heroExploded}
                compact
                darkStage
              />

              {/* Floating Industrial HUD Control Capsule */}
              <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-3 whitespace-nowrap rounded-full border border-white/15 bg-[#0D0E10]/82 px-4 py-2 shadow-2xl backdrop-blur-2xl">
                <button
                  type="button"
                  onClick={() => setHeroExploded((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono-tech text-[10px] uppercase tracking-wider transition-colors ${
                    heroExploded
                      ? 'bg-[#E04F2E] text-white'
                      : 'border border-white/20 text-[#F5F4F0]/85 hover:border-white/45'
                  }`}
                >
                  <Layers className="h-3 w-3" />
                  <span>{heroExploded ? (isZh ? '还原整机' : 'Assemble') : isZh ? '透视爆炸拆解' : 'Explode View'}</span>
                </button>

                <span className="h-3.5 w-px bg-white/15" />

                <div className="flex items-center gap-2">
                  {heroFinishes.map((f, idx) => (
                    <button
                      key={f.hex}
                      type="button"
                      onClick={() => setHeroFinishIndex(idx)}
                      title={isZh ? f.nameZh : f.nameEn}
                      className={`h-4 w-4 rounded-full border transition-transform ${
                        idx === heroFinishIndex
                          ? 'scale-125 border-[#E04F2E] ring-2 ring-[#E04F2E]/40'
                          : 'border-white/35 hover:scale-110'
                      }`}
                      style={{ backgroundColor: f.hex }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Bottom Architectural Telemetry Ribbon */}
        <div className="relative z-10 border-t border-white/10 bg-[#0D0E10]/80 backdrop-blur-md">
          <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-5 px-6 py-5 sm:flex-row sm:items-center lg:px-8">
            <div className="grid grid-cols-3 gap-8 sm:gap-14">
              <div>
                <div className="font-mono-tech text-xl font-semibold text-white sm:text-2xl">
                  40<span className="text-sm text-[#E04F2E]">mm</span>
                </div>
                <div className="mt-0.5 text-[11px] text-[#8E9299]">{t('hero.statDriverLabel')}</div>
              </div>
              <div>
                <div className="font-mono-tech text-xl font-semibold text-white sm:text-2xl">
                  48<span className="text-sm text-[#E04F2E]">dB</span>
                </div>
                <div className="mt-0.5 text-[11px] text-[#8E9299]">{t('hero.statAncLabel')}</div>
              </div>
              <div>
                <div className="font-mono-tech text-xl font-semibold text-white sm:text-2xl">
                  60<span className="text-sm text-[#E04F2E]">h</span>
                </div>
                <div className="mt-0.5 text-[11px] text-[#8E9299]">{t('hero.statBatteryLabel')}</div>
              </div>
            </div>

            <a
              href="#act-1"
              className="inline-flex items-center gap-2 font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[#8E9299] transition-colors hover:text-white"
            >
              <span>{t('hero.scrollHint')}</span>
              <ChevronDown className="h-4 w-4 animate-bounce text-[#E04F2E]" />
            </a>
          </div>
        </div>
      </section>

      {/* ACT 01: ACOUSTIC CAVITY ARCHITECTURE */}
      <section id="act-1" className="bg-[#F5F4F0] py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="grid gap-14 lg:grid-cols-12 lg:items-center">
            <div className="gsap-reveal lg:col-span-6">
              <span className="font-mono-tech text-xs uppercase tracking-[0.22em] text-[#E04F2E]">
                {t('narrative.act1Tag')}
              </span>
              <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-[#111214] sm:text-5xl">
                {t('narrative.act1Title')}
              </h2>
              <p className="mt-5 text-sm leading-relaxed text-[#111214]/70 sm:text-base">
                {t('narrative.act1Body')}
              </p>

              <div className="mt-10 grid grid-cols-2 gap-6 border-t border-[#111214]/10 pt-8">
                <div>
                  <div
                    className="gsap-counter font-mono-tech text-3xl font-semibold text-[#111214]"
                    data-target="0.01"
                    data-decimals="2"
                    data-suffix="mm"
                  >
                    0.01mm
                  </div>
                  <div className="mt-1 text-xs text-[#111214]/60">
                    {t('narrative.act1Metrics.cnc')}
                  </div>
                </div>
                <div>
                  <div
                    className="gsap-counter font-mono-tech text-3xl font-semibold text-[#111214]"
                    data-target="0.08"
                    data-decimals="2"
                    data-suffix="%"
                  >
                    0.08%
                  </div>
                  <div className="mt-1 text-xs text-[#111214]/60">
                    {t('narrative.act1Metrics.thd')}
                  </div>
                </div>
                <div>
                  <div
                    className="gsap-counter font-mono-tech text-3xl font-semibold text-[#111214]"
                    data-target="8"
                    data-decimals="0"
                    data-suffix="-Mic"
                  >
                    8-Mic
                  </div>
                  <div className="mt-1 text-xs text-[#111214]/60">
                    {t('narrative.act1Metrics.mics')}
                  </div>
                </div>
                <div>
                  <div
                    className="gsap-counter font-mono-tech text-3xl font-semibold text-[#E04F2E]"
                    data-target="48"
                    data-decimals="0"
                    data-suffix="kHz"
                  >
                    48kHz
                  </div>
                  <div className="mt-1 text-xs text-[#111214]/60">
                    {t('narrative.act1Metrics.freq')}
                  </div>
                </div>
              </div>
            </div>

            <div className="gsap-reveal lg:col-span-6">
              <div className="rounded-[32px] border border-[#111214]/10 bg-[#EAE7DF] p-6 sm:p-8">
                <div className="mb-6 flex items-center justify-between font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[#111214]/55">
                  <span>EXPLODED ACOUSTIC ARCHITECTURE</span>
                  <span className="text-[#E04F2E]">REV 4.2 · CNC 6061</span>
                </div>

                <div className="space-y-3.5">
                  {[
                    { idx: '01', icon: Shield, title: t('narrative.act1Layer1'), sub: t('narrative.act1Layer1Sub'), spec: '6061-T6' },
                    { idx: '02', icon: Layers, title: t('narrative.act1Layer2'), sub: t('narrative.act1Layer2Sub'), spec: '68.4% OPEN' },
                    { idx: '03', icon: Cpu, title: t('narrative.act1Layer3'), sub: t('narrative.act1Layer3Sub'), spec: '40MM BE' },
                    { idx: '04', icon: Sparkles, title: t('narrative.act1Layer4'), sub: t('narrative.act1Layer4Sub'), spec: '-26DB SEAL' },
                  ].map((layer) => {
                    const Icon = layer.icon;
                    return (
                      <div
                        key={layer.idx}
                        className="group flex items-center justify-between gap-4 rounded-2xl border border-[#111214]/10 bg-[#F5F4F0] p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#E04F2E]/40 hover:shadow-md"
                      >
                        <div className="flex items-center gap-4">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0D0E10] text-[#E04F2E]">
                            <Icon className="h-4 w-4" />
                          </span>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono-tech text-[10px] text-[#8E9299]">
                                {layer.idx}
                              </span>
                              <h3 className="text-sm font-semibold text-[#111214]">
                                {layer.title}
                              </h3>
                            </div>
                            <p className="mt-0.5 text-xs text-[#111214]/65">{layer.sub}</p>
                          </div>
                        </div>
                        <span className="hidden shrink-0 rounded-full border border-[#111214]/10 px-2.5 py-1 font-mono-tech text-[10px] text-[#111214]/70 sm:inline">
                          {layer.spec}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ACT 02: INTERACTIVE ACOUSTIC BLUEPRINTS & MATERIAL MICROSCOPE */}
      <AcousticBlueprints />

      {/* ACT 03: WEB AUDIO ACOUSTIC LAB 2.0 */}
      <AcousticLab />

      {/* ACT 04: FLAGSHIP PRODUCT MATRIX */}
      <section className="bg-[#F5F4F0] py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="gsap-reveal max-w-2xl">
            <span className="font-mono-tech text-xs uppercase tracking-[0.22em] text-[#E04F2E]">
              {t('narrative.act4Tag')}
            </span>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-[#111214] sm:text-5xl">
              {t('narrative.act4Title')}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#111214]/70 sm:text-base">
              {t('narrative.act4Subtitle')}
            </p>
          </div>

          <div className="mt-14 grid gap-8 lg:grid-cols-2">
            {products.map((product) => (
              <div
                key={product.id}
                className="gsap-reveal flex flex-col justify-between rounded-[32px] border border-[#111214]/12 bg-white p-7 shadow-sm transition-all duration-300 hover:shadow-xl sm:p-9"
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#111214]/10 pb-6">
                    <div>
                      <span className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#8E9299]">
                        {product.slug.toUpperCase()}
                      </span>
                      <h3 className="mt-1 font-display text-2xl font-bold text-[#111214]">
                        {isZh ? product.nameZh : product.nameEn}
                      </h3>
                    </div>
                    <div className="text-right">
                      <div className="text-[11px] text-[#8E9299]">{t('narrative.basePriceFrom')}</div>
                      <div className="font-mono-tech text-2xl font-bold text-[#111214]">
                        ¥{product.basePrice.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <p className="mt-5 text-sm leading-relaxed text-[#111214]/70">
                    {isZh ? product.descriptionZh : product.descriptionEn}
                  </p>

                  <div className="mt-5 flex items-center gap-2.5">
                    {product.groupedOptions.finish.map((opt) => (
                      <span
                        key={opt.id}
                        title={isZh ? opt.labelZh : opt.labelEn}
                        className="h-5 w-5 rounded-full border border-[#111214]/20"
                        style={{ backgroundColor: opt.hexColor || '#8E9299' }}
                      />
                    ))}
                  </div>

                  <dl className="mt-7 divide-y divide-[#111214]/8 border-t border-[#111214]/10">
                    {specOrder.map((specKey) => {
                      const val = product.specs[specKey];
                      if (!val) return null;
                      return (
                        <div key={specKey} className="grid grid-cols-12 gap-3 py-3 text-xs sm:text-[13px]">
                          <dt className="col-span-4 font-mono-tech text-[#8E9299]">
                            {t(`narrative.specs.${specKey}`)}
                          </dt>
                          <dd className="col-span-8 text-[#111214]">{isZh ? val.zh : val.en}</dd>
                        </div>
                      );
                    })}
                  </dl>
                </div>

                <div className="mt-8 pt-2">
                  <Link
                    to={`/studio?product=${product.slug}`}
                    className="group flex w-full items-center justify-center gap-2 rounded-full bg-[#0D0E10] px-6 py-3.5 text-sm font-medium text-[#F5F4F0] transition-colors hover:bg-[#E04F2E]"
                  >
                    <span>{t('narrative.customizeModel')}</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* COMMUNITY GALLERY + VERIFIED AUDIOPHILE REVIEWS TEASER */}
      <section className="border-t border-[#111214]/10 bg-[#EAE7DF] py-24">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          {/* Curated Gallery */}
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="font-mono-tech text-xs uppercase tracking-[0.22em] text-[#E04F2E]">
                AURA BESPOKE ARCHIVE
              </span>
              <h2 className="mt-2 font-display text-3xl font-bold text-[#111214] sm:text-4xl">
                {isZh ? '全球藏家定制灵感画廊' : 'Curated Collector Commissions'}
              </h2>
            </div>
            <Link
              to="/gallery"
              className="inline-flex items-center gap-1.5 font-mono-tech text-xs font-semibold text-[#111214] underline decoration-[#E04F2E] underline-offset-4 hover:text-[#E04F2E]"
            >
              <span>{isZh ? '浏览全部方案' : 'Explore All Builds'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {gallery.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-3xl border border-[#111214]/10 bg-[#F5F4F0] p-6 shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tech text-[11px] font-semibold text-[#E04F2E]">
                      {item.shareCode}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono-tech text-xs text-[#8E9299]">
                      <Heart className="h-3.5 w-3.5 fill-[#E04F2E] text-[#E04F2E]" />
                      {item.upvotes}
                    </span>
                  </div>
                  <div className="mt-4 flex items-center gap-3.5">
                    <span
                      className="h-12 w-12 shrink-0 rounded-2xl border border-[#111214]/15 shadow-inner"
                      style={{
                        background: `linear-gradient(135deg, ${item.resolvedOptions.finish?.hexColor || '#C8CCD2'} 0%, ${item.resolvedOptions.cushion?.hexColor || '#2C2E34'} 100%)`,
                      }}
                    />
                    <div>
                      <div className="font-display text-base font-bold text-[#111214]">
                        {isZh ? item.productNameZh : item.productNameEn}
                      </div>
                      <div className="mt-0.5 text-xs text-[#8E9299]">
                        {item.creatorName || 'AURA Collector'}
                      </div>
                    </div>
                  </div>
                  {item.engravingText && (
                    <div className="mt-4 rounded-xl bg-[#0D0E10] px-3.5 py-2 font-mono-tech text-xs tracking-[0.18em] text-[#F5F4F0]">
                      “{item.engravingText}”
                    </div>
                  )}
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-[#111214]/10 pt-4">
                  <span className="font-mono-tech text-sm font-bold">
                    ¥{item.totalPrice.toLocaleString()}
                  </span>
                  <Link
                    to={`/studio?code=${item.shareCode}`}
                    className="rounded-full bg-[#111214] px-3.5 py-1.5 text-[11px] font-medium text-white hover:bg-[#E04F2E]"
                  >
                    {isZh ? '3D 还原同款' : 'Remix in 3D'}
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {/* Verified Reviews + Lounge Banner */}
          <div className="mt-20 grid gap-6 lg:grid-cols-12">
            <div className="grid gap-5 md:grid-cols-3 lg:col-span-12">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-3xl border border-[#111214]/10 bg-white p-6 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-0.5 text-[#E04F2E]">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                      ))}
                    </div>
                    <span className="font-mono-tech text-[10px] text-[#8E9299]">
                      SOUNDSTAGE {rev.soundstageScore} · ANC {rev.ancScore}
                    </span>
                  </div>
                  <h3 className="mt-3 text-sm font-bold text-[#111214]">
                    {isZh ? rev.titleZh : rev.titleEn}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#111214]/70">
                    {isZh ? rev.bodyZh : rev.bodyEn}
                  </p>
                  <div className="mt-4 border-t border-[#111214]/8 pt-3 text-[11px]">
                    <span className="font-semibold text-[#111214]">{rev.authorName}</span>
                    <span className="ml-2 text-[#8E9299]">{rev.authorTitle}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Private Lounge CTA Strip */}
          <div className="mt-12 flex flex-col items-start justify-between gap-6 rounded-[32px] bg-[#0D0E10] p-8 text-[#F5F4F0] sm:flex-row sm:items-center sm:p-10">
            <div>
              <span className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#E04F2E]">
                PRIVATE ACOUSTIC LOUNGES · SHANGHAI · BEIJING · TOKYO · COPENHAGEN
              </span>
              <h3 className="mt-2 font-display text-2xl font-bold sm:text-3xl">
                {isZh ? '预约 1 对 1 私享消声试听会' : 'Commission a Private 1-on-1 Listening Session'}
              </h3>
            </div>
            <Link
              to="/experience"
              className="shrink-0 rounded-full bg-[#E04F2E] px-7 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#c94122]"
            >
              {isZh ? '立即预约私享试听' : 'Reserve Lounge Pass'}
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
