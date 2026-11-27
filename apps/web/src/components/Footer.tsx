import { ArrowUpRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

export function Footer() {
  const { t, i18n } = useTranslation();
  const isZh = i18n.language === 'zh';

  return (
    <footer className="border-t border-white/10 bg-[#0D0E10] text-[#F5F4F0]">
      <div className="mx-auto max-w-7xl px-6 py-16 lg:px-8">
        <div className="grid gap-12 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-3">
              <span className="relative flex h-8 w-8 items-center justify-center rounded-full border border-white/25">
                <span className="h-3 w-3 rounded-full border border-white/80" />
                <span className="absolute right-0.5 top-0.5 h-1.5 w-1.5 rounded-full bg-[#E04F2E]" />
              </span>
              <span className="font-display text-xl font-bold tracking-[0.24em]">AURA</span>
            </div>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#F5F4F0]/60">
              {t('footer.description')}
            </p>
            <div className="mt-6 flex items-center gap-3 font-mono-tech text-[11px] text-[#8E9299]">
              <span>COPENHAGEN · SHANGHAI · BEIJING · TOKYO</span>
            </div>
          </div>

          <div>
            <h4 className="font-mono-tech text-xs uppercase tracking-[0.18em] text-[#8E9299]">
              {t('footer.colExplore')}
            </h4>
            <ul className="mt-4 space-y-3 text-sm text-[#F5F4F0]/75">
              <li>
                <Link to="/" className="transition-colors hover:text-white">
                  {t('nav.flagship')}
                </Link>
              </li>
              <li>
                <Link to="/studio" className="transition-colors hover:text-white">
                  {t('nav.studio')}
                </Link>
              </li>
              <li>
                <Link to="/gallery" className="transition-colors hover:text-white">
                  {isZh ? '灵感画廊' : 'Collector Gallery'}
                </Link>
              </li>
              <li>
                <Link to="/experience" className="transition-colors hover:text-white">
                  {isZh ? '私人试听室' : 'Private Lounges'}
                </Link>
              </li>
              <li>
                <Link to="/track" className="transition-colors hover:text-white">
                  {t('nav.track')}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-mono-tech text-xs uppercase tracking-[0.18em] text-[#8E9299]">
              {t('footer.colTech')}
            </h4>
            <ul className="mt-4 space-y-3 text-sm text-[#F5F4F0]/75">
              <li>
                <a
                  href="/api/docs"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 transition-colors hover:text-white"
                >
                  <span>{t('footer.apiDocs')}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </li>
              <li>
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1 transition-colors hover:text-white"
                >
                  <span>{t('footer.adminPortal')}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-8 font-mono-tech text-xs text-[#8E9299] sm:flex-row sm:items-center">
          <span>{t('footer.copyright')}</span>
          <span className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#E04F2E]" />
            <span>40MM BERYLLIUM · 48DB ADAPTIVE ANC · VIP CODE: AURA2026</span>
          </span>
        </div>
      </div>
    </footer>
  );
}
