import { motion } from 'framer-motion';
import { ArrowRight, Heart, Loader2, Sliders, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Footer } from '../components/Footer';
import { Navbar } from '../components/Navbar';
import { api } from '../lib/api';
import type { SavedConfig } from '../types/api';

export function GalleryPage() {
  const { i18n } = useTranslation();
  const isZh = i18n.language === 'zh';
  const [filter, setFilter] = useState<'all' | 'aura-one' | 'aura-monolith'>('all');
  const [sortBy, setSortBy] = useState<'popular' | 'latest'>('popular');
  const [items, setItems] = useState<SavedConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [upvotedCodes, setUpvotedCodes] = useState<string[]>([]);

  useEffect(() => {
    setLoading(true);
    api
      .getGallery(filter)
      .then(setItems)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [filter]);

  const sortedItems = [...items].sort((a, b) =>
    sortBy === 'latest'
      ? new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      : b.upvotes - a.upvotes
  );

  const handleUpvote = async (shareCode: string) => {
    if (upvotedCodes.includes(shareCode)) return;
    setUpvotedCodes((prev) => [...prev, shareCode]);
    try {
      const updated = await api.upvoteGallery(shareCode);
      setItems((prev) => prev.map((it) => (it.shareCode === shareCode ? updated : it)));
    } catch {
      setUpvotedCodes((prev) => prev.filter((c) => c !== shareCode));
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F4F0] text-[#111214]">
      <Navbar theme="light" />

      <main className="mx-auto w-full max-w-7xl flex-1 px-6 pb-24 pt-32 lg:px-8">
        <div className="flex flex-col justify-between gap-6 border-b border-[#111214]/10 pb-8 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center gap-2 font-mono-tech text-xs uppercase tracking-[0.22em] text-[#E04F2E]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>AURA BESPOKE ARCHIVE</span>
            </span>
            <h1 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-5xl">
              {isZh ? '全球藏家 3D 定制灵感画廊' : 'Collector 3D Commission Gallery'}
            </h1>
            <p className="mt-3 max-w-2xl text-sm text-[#111214]/65">
              {isZh
                ? '探索来自全球建筑师、混音师与藏家设计的 AURA 定制配色方案。点赞收藏或一键载入 3D 工坊进行二次创作。'
                : 'Explore bespoke metal, leather, and engraving commissions created by architects and engineers worldwide. Upvote or remix any build directly in 3D Studio.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { key: 'all', zh: '全部作品', en: 'All' },
                { key: 'aura-one', zh: 'AURA One', en: 'AURA One' },
                { key: 'aura-monolith', zh: 'AURA Monolith', en: 'AURA Monolith' },
              ] as const
            ).map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                className={`rounded-full px-4 py-2 text-xs font-medium transition-colors ${
                  filter === f.key
                    ? 'bg-[#0D0E10] text-white'
                    : 'border border-[#111214]/15 bg-white text-[#111214]/75 hover:border-[#111214]/40'
                }`}
              >
                {isZh ? f.zh : f.en}
              </button>
            ))}
            <span className="mx-1 h-4 w-px bg-[#111214]/15" />
            <button
              type="button"
              onClick={() => setSortBy((s) => (s === 'popular' ? 'latest' : 'popular'))}
              className="rounded-full border border-[#111214]/15 bg-white px-3.5 py-2 font-mono-tech text-[11px] text-[#111214]/80 hover:border-[#E04F2E] hover:text-[#E04F2E]"
            >
              {sortBy === 'popular'
                ? isZh
                  ? '排序：最受欢迎'
                  : 'Sort: Popular'
                : isZh
                  ? '排序：最新发布'
                  : 'Sort: Latest'}
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <Loader2 className="h-7 w-7 animate-spin text-[#E04F2E]" />
          </div>
        ) : (
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {sortedItems.map((item, idx) => {
              const finishHex = item.resolvedOptions.finish?.hexColor || '#C8CCD2';
              const cushionHex = item.resolvedOptions.cushion?.hexColor || '#2C2E34';
              const hasVoted = upvotedCodes.includes(item.shareCode);

              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04, duration: 0.4 }}
                  className="group flex flex-col justify-between overflow-hidden rounded-[28px] border border-[#111214]/10 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
                >
                  {/* Visual Swatch Header */}
                  <div
                    className="relative h-44 p-5"
                    style={{
                      background: `radial-gradient(circle at 75% 30%, ${finishHex} 0%, ${cushionHex} 100%)`,
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-[#0D0E10]/75 px-3 py-1 font-mono-tech text-[10px] tracking-widest text-white backdrop-blur-md">
                        {item.shareCode}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleUpvote(item.shareCode)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono-tech text-xs backdrop-blur-md transition-all ${
                          hasVoted
                            ? 'bg-[#E04F2E] text-white'
                            : 'bg-[#0D0E10]/70 text-white hover:bg-[#E04F2E]'
                        }`}
                      >
                        <Heart className={`h-3.5 w-3.5 ${hasVoted ? 'fill-white' : ''}`} />
                        <span>{item.upvotes}</span>
                      </button>
                    </div>

                    {item.engravingText && (
                      <div className="absolute bottom-4 left-5 right-5 rounded-xl border border-white/20 bg-[#0D0E10]/75 px-4 py-2 text-center font-mono-tech text-xs tracking-[0.22em] text-[#F5F4F0] backdrop-blur-md">
                        {item.engravingText}
                      </div>
                    )}
                  </div>

                  {/* Card Details */}
                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <div className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#8E9299]">
                        {item.creatorName || (isZh ? 'AURA 定制藏家' : 'AURA Collector')}
                      </div>
                      <h2 className="mt-1 font-display text-lg font-bold text-[#111214]">
                        {isZh ? item.productNameZh : item.productNameEn}
                      </h2>

                      <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#111214]/10 bg-[#F5F4F0] px-2.5 py-1">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: finishHex }}
                          />
                          {item.resolvedOptions.finish
                            ? isZh
                              ? item.resolvedOptions.finish.labelZh
                              : item.resolvedOptions.finish.labelEn
                            : item.selected.finish}
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#111214]/10 bg-[#F5F4F0] px-2.5 py-1">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: cushionHex }}
                          />
                          {item.resolvedOptions.cushion
                            ? isZh
                              ? item.resolvedOptions.cushion.labelZh
                              : item.resolvedOptions.cushion.labelEn
                            : item.selected.cushion}
                        </span>
                      </div>
                    </div>

                    <div className="mt-6 flex items-center justify-between border-t border-[#111214]/10 pt-4">
                      <span className="font-mono-tech text-base font-bold text-[#111214]">
                        ¥{item.totalPrice.toLocaleString()}
                      </span>
                      <Link
                        to={`/studio?code=${item.shareCode}`}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#0D0E10] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#E04F2E]"
                      >
                        <Sliders className="h-3.5 w-3.5" />
                        <span>{isZh ? '载入 3D 工坊' : 'Remix in 3D'}</span>
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
