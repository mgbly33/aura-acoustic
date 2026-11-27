import { ArrowLeft, Loader2, Lock, ShieldCheck, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { toggleLanguage } from '../i18n';
import { api, ApiClientError, setAdminToken } from '../lib/api';

export function AdminLoginPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFillDemo = () => {
    setEmail('admin@aura-audio.com');
    setPassword('AuraAdmin2026!');
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { token } = await api.adminLogin(email.trim(), password);
      setAdminToken(token);
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#111214] px-6 py-8 text-[#F5F4F0]">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-mono-tech text-[#8E9299] transition-colors hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{t('admin.backHome')}</span>
        </Link>
        <button
          type="button"
          onClick={toggleLanguage}
          className="rounded-full border border-white/20 px-3 py-1 font-mono-tech text-[11px] text-[#F5F4F0]/80 hover:border-white/50"
        >
          {i18n.language === 'zh' ? '中 / EN' : 'EN / 中'}
        </button>
      </div>

      <div className="mx-auto w-full max-w-md py-12">
        <div className="rounded-[32px] border border-white/12 bg-[#17191D] p-8 shadow-2xl">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#E04F2E]/15 text-[#E04F2E]">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <div className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#8E9299]">
                {t('admin.loginTag')}
              </div>
              <h1 className="font-display text-xl font-bold text-white">
                {t('admin.loginTitle')}
              </h1>
            </div>
          </div>

          <p className="mt-4 text-xs leading-relaxed text-[#F5F4F0]/60">
            {t('admin.loginSubtitle')}
          </p>

          {import.meta.env.VITE_PUBLIC_SHOWCASE !== 'true' && <button
            type="button"
            onClick={handleFillDemo}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl border border-[#E04F2E]/40 bg-[#E04F2E]/12 px-4 py-2.5 text-xs font-medium text-[#E04F2E] transition-colors hover:bg-[#E04F2E] hover:text-white"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{t('admin.fillDemoAdmin')}</span>
          </button>}

          {error && (
            <div className="mt-4 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="text-xs font-medium text-[#F5F4F0]/80">{t('admin.email')}</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@aura-audio.com"
                className="mt-1.5 w-full rounded-2xl border border-white/15 bg-[#111214] px-4 py-3 text-sm text-white placeholder:text-[#8E9299]/50 focus:border-[#E04F2E] focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-[#F5F4F0]/80">
                {t('admin.password')}
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="mt-1.5 w-full rounded-2xl border border-white/15 bg-[#111214] px-4 py-3 text-sm text-white placeholder:text-[#8E9299]/50 focus:border-[#E04F2E] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#E04F2E] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#c94122] disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Lock className="h-4 w-4" />
              )}
              <span>{loading ? t('admin.signingIn') : t('admin.signIn')}</span>
            </button>
          </form>
        </div>
      </div>

      <div className="text-center font-mono-tech text-[11px] text-[#8E9299]">
        AURA ACOUSTIC OPERATIONS · JWT BEARER AUTH
      </div>
    </div>
  );
}
