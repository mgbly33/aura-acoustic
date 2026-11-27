import { AnimatePresence, motion } from 'framer-motion';
import { Menu, ShieldCheck, Sliders, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router-dom';
import { toggleLanguage } from '../i18n';
import { api } from '../lib/api';
import type { SiteSettings } from '../types/api';

interface NavbarProps {
  theme?: 'dark' | 'light';
}

export function Navbar({ theme = 'light' }: NavbarProps) {
  const { t, i18n } = useTranslation();
  const isZh = i18n.language === 'zh';
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [settings, setSettings] = useState<SiteSettings | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    api
      .getPublicSettings()
      .then(setSettings)
      .catch(() => {});
  }, [location.pathname]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.hash]);

  const isDarkHero = theme === 'dark' && !scrolled;
  const announcement = settings?.announcement;
  const announcementText = announcement?.active
    ? isZh
      ? announcement.zh
      : announcement.en
    : null;

  const navLinks = [
    { label: t('nav.flagship'), to: '/' },
    { label: t('nav.lab'), to: '/#acoustic-lab' },
    { label: t('nav.studio'), to: '/studio' },
    { label: isZh ? '灵感画廊' : 'Gallery', to: '/gallery' },
    { label: isZh ? '私人试听' : 'Lounges', to: '/experience' },
    { label: t('nav.track'), to: '/track' },
  ];

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      {announcementText && (
        <div className="border-b border-white/10 bg-[#0D0E10] px-4 py-1.5 text-center text-[11px] tracking-[0.12em] text-[#F5F4F0]/80">
          <span className="inline-flex items-center gap-2 font-mono-tech">
            <span className="h-1.5 w-1.5 rounded-full bg-[#E04F2E] animate-pulse" />
            <span>{announcementText}</span>
          </span>
        </div>
      )}

      <div className="mx-auto max-w-[1440px] px-4 pt-3 sm:px-6 lg:px-8">
        <nav
          className={`flex items-center justify-between rounded-full border px-5 py-2.5 backdrop-blur-2xl transition-all duration-500 aura-transition ${
            isDarkHero
              ? 'border-white/12 bg-[#0D0E10]/65 text-[#F5F4F0] shadow-[0_12px_40px_rgba(0,0,0,0.35)]'
              : 'border-[#111214]/10 bg-[#F5F4F0]/88 text-[#111214] shadow-[0_12px_36px_rgba(13,14,16,0.08)]'
          }`}
        >
          {/* Left Brand Mark */}
          <Link to="/" className="group flex items-center gap-2.5">
            <span className="relative flex h-7 w-7 items-center justify-center rounded-full border border-current/25 transition-transform duration-300 group-hover:rotate-45">
              <span className="h-2.5 w-2.5 rounded-full border border-current/80" />
              <span className="absolute right-0.5 top-0.5 h-1.5 w-1.5 rounded-full bg-[#E04F2E]" />
            </span>
            <div className="flex items-baseline gap-2">
              <span className="font-display text-lg font-bold tracking-[0.24em]">AURA</span>
              <span className="hidden font-mono-tech text-[9px] uppercase tracking-[0.2em] opacity-50 xl:inline">
                {t('brand.tagline')}
              </span>
            </div>
          </Link>

          {/* Center Nav */}
          <div className="hidden items-center gap-6 lg:flex">
            {navLinks.map((item) => {
              const active =
                item.to === '/'
                  ? location.pathname === '/' && !location.hash
                  : item.to.startsWith('/#')
                    ? location.pathname === '/' && location.hash === '#acoustic-lab'
                    : location.pathname.startsWith(item.to);

              if (item.to.startsWith('/#')) {
                return (
                  <a
                    key={item.to}
                    href={item.to}
                    className={`text-xs font-medium tracking-[0.06em] transition-colors ${
                      active ? 'text-[#E04F2E]' : 'opacity-72 hover:opacity-100'
                    }`}
                  >
                    {item.label}
                  </a>
                );
              }

              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`text-xs font-medium tracking-[0.06em] transition-colors ${
                    active ? 'text-[#E04F2E]' : 'opacity-72 hover:opacity-100'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLanguage}
              className={`rounded-full border px-2.5 py-1 font-mono-tech text-[11px] tracking-wider transition-colors ${
                isDarkHero
                  ? 'border-white/20 text-[#F5F4F0]/90 hover:border-white/50'
                  : 'border-[#111214]/15 text-[#111214]/80 hover:border-[#111214]/45'
              }`}
              aria-label="Toggle language"
            >
              {isZh ? '中 / EN' : 'EN / 中'}
            </button>

            <Link
              to="/studio"
              className="hidden items-center gap-1.5 rounded-full bg-[#E04F2E] px-4 py-1.5 text-xs font-medium text-white shadow-[0_6px_20px_rgba(224,79,46,0.35)] transition-all duration-300 hover:bg-[#c94122] active:scale-95 sm:inline-flex"
            >
              <Sliders className="h-3.5 w-3.5" />
              <span>{t('nav.startCustom')}</span>
            </Link>

            <Link
              to="/admin"
              title={t('nav.admin')}
              className={`hidden items-center gap-1 rounded-full px-2.5 py-1.5 font-mono-tech text-[11px] opacity-60 transition-opacity hover:opacity-100 xl:inline-flex ${
                isDarkHero ? 'text-[#F5F4F0]' : 'text-[#111214]'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{t('nav.admin')}</span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-current/20 lg:hidden"
              aria-label={t('nav.menu')}
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </nav>

        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="mt-2 rounded-3xl border border-[#111214]/12 bg-[#F5F4F0]/96 p-5 text-[#111214] shadow-2xl backdrop-blur-xl lg:hidden"
            >
              <div className="flex flex-col gap-2">
                {navLinks.map((item) =>
                  item.to.startsWith('/#') ? (
                    <a
                      key={item.to}
                      href={item.to}
                      onClick={() => setMobileOpen(false)}
                      className="rounded-xl px-3.5 py-2.5 text-sm font-medium hover:bg-[#111214]/5"
                    >
                      {item.label}
                    </a>
                  ) : (
                    <Link
                      key={item.to}
                      to={item.to}
                      className="rounded-xl px-3.5 py-2.5 text-sm font-medium hover:bg-[#111214]/5"
                    >
                      {item.label}
                    </Link>
                  )
                )}
                <div className="my-2 h-px bg-[#111214]/10" />
                <div className="flex items-center gap-3">
                  <Link
                    to="/studio"
                    className="flex-1 rounded-full bg-[#E04F2E] px-4 py-2.5 text-center text-xs font-medium text-white"
                  >
                    {t('nav.startCustom')}
                  </Link>
                  <Link
                    to="/admin"
                    className="rounded-full border border-[#111214]/15 px-4 py-2.5 font-mono-tech text-xs text-[#111214]/80"
                  >
                    {t('nav.admin')}
                  </Link>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
