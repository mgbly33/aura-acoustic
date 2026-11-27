import { AnimatePresence, motion } from 'framer-motion';
import {
  Camera,
  Check,
  Copy,
  Download,
  Eye,
  Layers,
  Link2,
  Loader2,
  PackageCheck,
  Rotate3d,
  Sparkles,
  Sun,
  Tag,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { Navbar } from '../components/Navbar';
import {
  type CameraPresetKey,
  type StudioLightingPreset,
  ThreeHardwareScene,
} from '../components/ThreeHardwareScene';
import { api, ApiClientError } from '../lib/api';
import type {
  EngravingFont,
  ProductModel,
  PromoValidation,
  Reservation,
  SavedConfig,
  SiteSettings,
} from '../types/api';

const reservationFormSchema = z.object({
  customerName: z.string().trim().min(2),
  customerEmail: z.string().trim().email(),
  customerPhone: z.string().trim().min(6),
  shippingCity: z.string().trim().min(2),
  note: z.string().trim().max(300).optional(),
});

export function StudioPage() {
  const { t, i18n } = useTranslation();
  const isZh = i18n.language === 'zh';
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState<ProductModel[]>([]);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Configuration state
  const [selectedSlug, setSelectedSlug] = useState<string>(
    searchParams.get('product') || 'aura-one'
  );
  const [finishCode, setFinishCode] = useState<string>('');
  const [cushionCode, setCushionCode] = useState<string>('');
  const [accessoryCodes, setAccessoryCodes] = useState<string[]>([]);
  const [engravingText, setEngravingText] = useState<string>('');
  const [engravingFont, setEngravingFont] = useState<EngravingFont>('mono');

  // 3D Stage interactive controls
  const [cameraPreset, setCameraPreset] = useState<CameraPresetKey>('angle');
  const [cameraTrigger, setCameraTrigger] = useState<number>(0);
  const [lightingPreset, setLightingPreset] = useState<StudioLightingPreset>('gallery');
  const [exploded, setExploded] = useState<number>(0);
  const [autoRotate, setAutoRotate] = useState<boolean>(false);
  const [showHotspots, setShowHotspots] = useState<boolean>(false);
  const captureFnRef = useRef<(() => string | null) | null>(null);

  const selectCamera = (preset: CameraPresetKey) => {
    setCameraPreset(preset);
    setCameraTrigger((n) => n + 1);
  };

  // Share & Community publish state
  const [publishToGallery, setPublishToGallery] = useState<boolean>(true);
  const [creatorName, setCreatorName] = useState<string>('');
  const [savingShare, setSavingShare] = useState(false);
  const [savedShare, setSavedShare] = useState<SavedConfig | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);
  const [restoredFromCode, setRestoredFromCode] = useState<string | null>(null);

  // Reservation drawer, promo code & receipt state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<PromoValidation | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [validatingPromo, setValidatingPromo] = useState(false);
  const [formValues, setFormValues] = useState({
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    shippingCity: '',
    note: '',
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [receipt, setReceipt] = useState<Reservation | null>(null);
  const [copiedOrderNo, setCopiedOrderNo] = useState(false);

  const registerCapture = useCallback((fn: () => string | null) => {
    captureFnRef.current = fn;
  }, []);

  useEffect(() => {
    let active = true;
    const codeParam = searchParams.get('code');
    const productParam = searchParams.get('product');

    async function init() {
      setLoading(true);
      setErrorMsg(null);
      try {
        const [prodList, pubSettings] = await Promise.all([
          api.getProducts(),
          api.getPublicSettings(),
        ]);
        if (!active) return;
        setProducts(prodList);
        setSettings(pubSettings);

        if (codeParam) {
          try {
            const restored = await api.getConfigByCode(codeParam);
            if (!active) return;
            setSelectedSlug(restored.productSlug);
            setFinishCode(restored.selected.finish);
            setCushionCode(restored.selected.cushion);
            setAccessoryCodes(restored.selected.accessories || []);
            setEngravingText(restored.engravingText || '');
            setEngravingFont(restored.engravingFont || 'mono');
            setSavedShare(restored);
            setRestoredFromCode(restored.shareCode);
            setLoading(false);
            return;
          } catch {
            // fallback
          }
        }

        const initialProduct = prodList.find((p) => p.slug === productParam) || prodList[0];
        if (initialProduct) {
          setSelectedSlug(initialProduct.slug);
          const firstFinish =
            initialProduct.groupedOptions.finish.find((o) => o.inStock) ||
            initialProduct.groupedOptions.finish[0];
          const firstCushion =
            initialProduct.groupedOptions.cushion.find((o) => o.inStock) ||
            initialProduct.groupedOptions.cushion[0];
          setFinishCode(firstFinish?.code || '');
          setCushionCode(firstCushion?.code || '');
          setAccessoryCodes([]);
        }
      } catch (err) {
        if (active) setErrorMsg(err instanceof Error ? err.message : 'Failed to load products');
      } finally {
        if (active) setLoading(false);
      }
    }

    init();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentProduct = useMemo(
    () => products.find((p) => p.slug === selectedSlug) || products[0] || null,
    [products, selectedSlug]
  );

  const handleSelectModel = (slug: string) => {
    const nextProd = products.find((p) => p.slug === slug);
    if (!nextProd) return;
    setSelectedSlug(slug);
    const firstFinish =
      nextProd.groupedOptions.finish.find((o) => o.inStock) ||
      nextProd.groupedOptions.finish[0];
    const firstCushion =
      nextProd.groupedOptions.cushion.find((o) => o.inStock) ||
      nextProd.groupedOptions.cushion[0];
    setFinishCode(firstFinish?.code || '');
    setCushionCode(firstCushion?.code || '');
    setAccessoryCodes([]);
    setSavedShare(null);
    setRestoredFromCode(null);
    setExploded(0);
    setCameraPreset('angle');
    setSearchParams({ product: slug }, { replace: true });
  };

  const activeFinish = useMemo(
    () =>
      currentProduct?.groupedOptions.finish.find((o) => o.code === finishCode) ||
      currentProduct?.groupedOptions.finish[0] ||
      null,
    [currentProduct, finishCode]
  );

  const activeCushion = useMemo(
    () =>
      currentProduct?.groupedOptions.cushion.find((o) => o.code === cushionCode) ||
      currentProduct?.groupedOptions.cushion[0] ||
      null,
    [currentProduct, cushionCode]
  );

  const activeAccessories = useMemo(
    () =>
      (currentProduct?.groupedOptions.accessory || []).filter((o) =>
        accessoryCodes.includes(o.code)
      ),
    [currentProduct, accessoryCodes]
  );

  const optionsPrice = useMemo(() => {
    const f = activeFinish?.priceDelta || 0;
    const c = activeCushion?.priceDelta || 0;
    const a = activeAccessories.reduce((sum, item) => sum + item.priceDelta, 0);
    return f + c + a;
  }, [activeFinish, activeCushion, activeAccessories]);

  const subtotalPrice = (currentProduct?.basePrice || 0) + optionsPrice;
  const finalPrice = Math.max(0, subtotalPrice - (appliedPromo?.discountAmount || 0));
  const monthlyPayment = Math.round(finalPrice / 12);

  useEffect(() => {
    if (appliedPromo && subtotalPrice < appliedPromo.minOrderAmount) {
      setAppliedPromo(null);
    }
  }, [appliedPromo, subtotalPrice]);

  const hasOutOfStockSelection = Boolean(
    (activeFinish && !activeFinish.inStock) ||
      (activeCushion && !activeCushion.inStock) ||
      activeAccessories.some((a) => !a.inStock)
  );

  const toggleAccessory = (code: string, inStock: boolean) => {
    if (!inStock) return;
    setSavedShare(null);
    setAccessoryCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  // Export High-Res Bespoke Poster Snapshot
  const handleDownloadPoster = () => {
    const rawDataUrl = captureFnRef.current?.();
    if (!rawDataUrl || !currentProduct) return;

    const img = new Image();
    img.onload = () => {
      const poster = document.createElement('canvas');
      poster.width = 1600;
      poster.height = 1120;
      const ctx = poster.getContext('2d');
      if (!ctx) return;

      const isDark = lightingPreset === 'noir' || lightingPreset === 'copper';
      ctx.fillStyle = isDark ? '#0D0E10' : '#ECEAE3';
      ctx.fillRect(0, 0, poster.width, poster.height);

      // Draw captured 3D stage centered
      const scale = Math.min(1440 / img.width, 860 / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, (poster.width - dw) / 2, 70 + (840 - dh) / 2, dw, dh);

      // Architectural bottom spec strip
      ctx.fillStyle = '#0D0E10';
      ctx.fillRect(0, 940, poster.width, 180);
      ctx.fillStyle = '#E04F2E';
      ctx.fillRect(0, 940, poster.width, 3);

      ctx.fillStyle = '#F5F4F0';
      ctx.font = '700 32px "Syne", sans-serif';
      ctx.fillText('AURA BESPOKE COMMISSION', 72, 1010);

      ctx.fillStyle = '#8E9299';
      ctx.font = '500 20px "JetBrains Mono", monospace';
      const specLine = `${currentProduct.nameEn.toUpperCase()}  ·  ${(
        activeFinish?.labelEn || ''
      ).toUpperCase()}  ·  ${(activeCushion?.labelEn || '').toUpperCase()}${
        engravingText.trim() ? `  ·  "${engravingText.trim().toUpperCase()}"` : ''
      }`;
      ctx.fillText(specLine, 72, 1062);

      ctx.fillStyle = '#F5F4F0';
      ctx.textAlign = 'right';
      ctx.font = '700 36px "JetBrains Mono", monospace';
      ctx.fillText(`¥${finalPrice.toLocaleString()}`, 1528, 1038);

      const link = document.createElement('a');
      link.download = `AURA-${currentProduct.slug}-${Date.now()}.png`;
      link.href = poster.toDataURL('image/png');
      link.click();
    };
    img.src = rawDataUrl;
  };

  const handleGenerateShare = async () => {
    if (!currentProduct || !activeFinish || !activeCushion) return;
    setSavingShare(true);
    setErrorMsg(null);
    try {
      const saved = await api.saveConfig({
        productSlug: currentProduct.slug,
        finishCode: activeFinish.code,
        cushionCode: activeCushion.code,
        accessoryCodes,
        engravingText: engravingText.trim() || null,
        engravingFont,
        creatorName: creatorName.trim() || null,
        isPublic: publishToGallery,
      });
      setSavedShare(saved);
      setSearchParams({ code: saved.shareCode }, { replace: true });
      const shareUrl = `${window.location.origin}/studio?code=${saved.shareCode}`;
      await navigator.clipboard?.writeText(shareUrl).catch(() => {});
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 3200);
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Failed to save configuration');
    } finally {
      setSavingShare(false);
    }
  };

  const handleApplyPromo = async () => {
    if (!promoInput.trim()) return;
    setValidatingPromo(true);
    setPromoError(null);
    try {
      const validated = await api.validatePromo(promoInput.trim(), subtotalPrice);
      setAppliedPromo(validated);
    } catch (err) {
      setAppliedPromo(null);
      setPromoError(err instanceof ApiClientError ? err.message : 'Invalid promo code');
    } finally {
      setValidatingPromo(false);
    }
  };

  const handleSubmitReservation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentProduct || !activeFinish || !activeCushion) return;
    setFormError(null);

    const parsed = reservationFormSchema.safeParse(formValues);
    if (!parsed.success) {
      setFormError(
        isZh
          ? '请完整填写有效的姓名、邮箱、电话和配送城市。'
          : 'Please provide a valid name, email, phone, and shipping city.'
      );
      return;
    }

    setSubmittingOrder(true);
    try {
      const created = await api.createReservation({
        promoCode: appliedPromo?.code || undefined,
        config: {
          productSlug: currentProduct.slug,
          finishCode: activeFinish.code,
          cushionCode: activeCushion.code,
          accessoryCodes,
          engravingText: engravingText.trim() || null,
          engravingFont,
        },
        customerName: parsed.data.customerName,
        customerEmail: parsed.data.customerEmail,
        customerPhone: parsed.data.customerPhone,
        shippingCity: parsed.data.shippingCity,
        note: parsed.data.note || undefined,
      });
      setReceipt(created);
    } catch (err) {
      setFormError(err instanceof ApiClientError ? err.message : 'Failed to submit reservation');
    } finally {
      setSubmittingOrder(false);
    }
  };

  const leadTimeText = engravingText.trim()
    ? isZh
      ? settings?.delivery?.engravedLeadZh || '7–10 个工作日含激光镌刻与声学复测'
      : settings?.delivery?.engravedLeadEn || '7–10 business days with laser engraving'
    : isZh
      ? settings?.delivery?.standardLeadZh || '5–7 个工作日定制排产发货'
      : settings?.delivery?.standardLeadEn || '5–7 business days bespoke assembly';

  const stageBgClass: Record<StudioLightingPreset, string> = {
    gallery: 'from-[#ECEAE3] via-[#F5F4F0] to-[#DFDCD2] text-[#111214]',
    daylight: 'from-[#F9F6EE] via-[#F5F1E6] to-[#E8E2D2] text-[#111214]',
    noir: 'from-[#17191F] via-[#0D0E10] to-[#1A1D24] text-[#F5F4F0]',
    copper: 'from-[#241B17] via-[#14100E] to-[#2B1D17] text-[#F5F4F0]',
  };
  const isDarkLighting = lightingPreset === 'noir' || lightingPreset === 'copper';

  return (
    <div className="min-h-screen bg-[#F5F4F0] text-[#111214]">
      <Navbar theme="light" />

      <main className="mx-auto max-w-[1480px] px-4 pb-16 pt-28 sm:px-6 lg:px-8">
        {restoredFromCode && (
          <div className="mb-5 flex items-center justify-between rounded-2xl border border-[#E04F2E]/30 bg-[#E04F2E]/8 px-5 py-3 text-xs">
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-4 w-4 text-[#E04F2E]" />
              <span className="font-medium">
                {t('studio.restoredBanner')}:{' '}
                <strong className="font-mono-tech text-[#E04F2E]">{restoredFromCode}</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={() => setRestoredFromCode(null)}
              className="text-[#111214]/50 hover:text-[#111214]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="mb-5 rounded-2xl border border-red-300 bg-red-50 px-5 py-3 text-xs text-red-700">
            {errorMsg}
          </div>
        )}

        {loading || !currentProduct ? (
          <div className="flex h-[70vh] items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-[#E04F2E]" />
          </div>
        ) : (
          <div className="grid gap-7 lg:grid-cols-12">
            {/* LEFT: MUSEUM-GRADE 3D STUDIO STAGE */}
            <div className="lg:col-span-7 xl:col-span-8">
              <div
                className={`sticky top-28 flex flex-col overflow-hidden rounded-[32px] border border-[#111214]/12 bg-gradient-to-b shadow-[0_28px_70px_rgba(13,14,16,0.09)] transition-colors duration-500 ${stageBgClass[lightingPreset]}`}
              >
                {/* Top Stage Bar */}
                <div
                  className={`flex flex-wrap items-center justify-between gap-3 border-b px-6 py-4 ${
                    isDarkLighting ? 'border-white/10' : 'border-[#111214]/8'
                  }`}
                >
                  <div>
                    <div className="font-mono-tech text-[10px] uppercase tracking-[0.2em] opacity-55">
                      AURA STUDIO 2.0 · PBR METALLURGY
                    </div>
                    <h1 className="font-display text-lg font-bold sm:text-xl">
                      {isZh ? currentProduct.nameZh : currentProduct.nameEn}
                    </h1>
                  </div>

                  {/* Product Switcher */}
                  <div
                    className={`flex items-center gap-1 rounded-full border p-1 ${
                      isDarkLighting
                        ? 'border-white/15 bg-white/5'
                        : 'border-[#111214]/12 bg-white/80'
                    }`}
                  >
                    {products.map((p) => (
                      <button
                        key={p.slug}
                        type="button"
                        onClick={() => handleSelectModel(p.slug)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
                          p.slug === currentProduct.slug
                            ? 'bg-[#E04F2E] text-white shadow-sm'
                            : 'opacity-70 hover:opacity-100'
                        }`}
                      >
                        {p.slug === 'aura-one' ? 'AURA One' : 'AURA Monolith'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3D Canvas Viewport */}
                <div className="relative h-[430px] w-full sm:h-[490px] lg:h-[calc(100vh-205px)] lg:min-h-[490px] lg:max-h-[620px]">
                  <ThreeHardwareScene
                    productSlug={currentProduct.slug}
                    finishHex={activeFinish?.hexColor || '#D4D8DF'}
                    finishMetalness={activeFinish?.metalness ?? 0.86}
                    finishRoughness={activeFinish?.roughness ?? 0.22}
                    cushionHex={activeCushion?.hexColor || '#2C2E34'}
                    cushionMetalness={activeCushion?.metalness ?? 0.05}
                    cushionRoughness={activeCushion?.roughness ?? 0.76}
                    cushionCode={activeCushion?.code || ''}
                    accessoryCodes={accessoryCodes}
                    engravingText={engravingText}
                    engravingFont={engravingFont}
                    cameraPreset={cameraPreset}
                    cameraTrigger={cameraTrigger}
                    lightingPreset={lightingPreset}
                    exploded={exploded}
                    autoRotate={autoRotate}
                    showHotspots={showHotspots}
                    darkStage={isDarkLighting}
                    onRegisterCapture={registerCapture}
                  />

                  {/* Top Unified Responsive HUD Bar (zero overlap on 390px mobile) */}
                  <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap items-center justify-between gap-2 sm:inset-x-4 sm:top-4">
                    <div
                      className={`pointer-events-auto flex items-center gap-1 rounded-full border p-1 backdrop-blur-xl ${
                        isDarkLighting
                          ? 'border-white/15 bg-[#0D0E10]/70'
                          : 'border-[#111214]/12 bg-white/80'
                      }`}
                    >
                      <Sun className="ml-1.5 h-3.5 w-3.5 shrink-0 text-[#E04F2E]" />
                      {(
                        [
                          { key: 'gallery', zh: '美术馆', en: 'Gallery' },
                          { key: 'noir', zh: '暗夜轮廓', en: 'Noir' },
                          { key: 'daylight', zh: '北欧晨光', en: 'Daylight' },
                          { key: 'copper', zh: '暖铜棚拍', en: 'Copper' },
                        ] as const
                      ).map((l) => (
                        <button
                          key={l.key}
                          type="button"
                          onClick={() => setLightingPreset(l.key)}
                          className={`whitespace-nowrap rounded-full px-2 py-1 text-[10px] font-medium transition-colors sm:px-2.5 ${
                            lightingPreset === l.key
                              ? 'bg-[#E04F2E] text-white'
                              : 'opacity-70 hover:opacity-100'
                          }`}
                        >
                          {isZh ? l.zh : l.en}
                        </button>
                      ))}
                    </div>

                    <div className="pointer-events-auto flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setAutoRotate((v) => !v)}
                        title={isZh ? '360° 自动旋转展台' : 'Turntable Orbit'}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 font-mono-tech text-[10px] backdrop-blur-xl transition-colors sm:px-3 ${
                          autoRotate
                            ? 'border-[#E04F2E] bg-[#E04F2E] text-white'
                            : isDarkLighting
                              ? 'border-white/15 bg-[#0D0E10]/70 text-white/85'
                              : 'border-[#111214]/12 bg-white/80 text-[#111214]'
                        }`}
                      >
                        <Rotate3d className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">{isZh ? '展台旋转' : 'Orbit'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowHotspots((v) => !v)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 font-mono-tech text-[10px] backdrop-blur-xl transition-colors sm:px-3 ${
                          showHotspots
                            ? 'border-[#E04F2E] bg-[#E04F2E] text-white'
                            : isDarkLighting
                              ? 'border-white/15 bg-[#0D0E10]/70 text-white/85'
                              : 'border-[#111214]/12 bg-white/80 text-[#111214]'
                        }`}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">{isZh ? '结构标注' : 'Pins'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleDownloadPoster}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 font-mono-tech text-[10px] backdrop-blur-xl transition-colors sm:px-3 ${
                          isDarkLighting
                            ? 'border-white/15 bg-[#0D0E10]/70 text-white/85 hover:border-white/40'
                            : 'border-[#111214]/12 bg-white/80 text-[#111214] hover:border-[#111214]/40'
                        }`}
                      >
                        <Download className="h-3.5 w-3.5 text-[#E04F2E]" />
                        <span className="hidden sm:inline">{isZh ? '导出定制海报' : 'Poster PNG'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Bottom Interactive Dock: Camera Presets + Exploded Assembly Slider */}
                  <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-3">
                    {/* Camera Presets */}
                    <div
                      className={`flex flex-wrap items-center gap-1 rounded-full border p-1 shadow-lg backdrop-blur-xl ${
                        isDarkLighting
                          ? 'border-white/15 bg-[#0D0E10]/80'
                          : 'border-[#111214]/12 bg-white/88'
                      }`}
                    >
                      {(
                        [
                          { key: 'front', label: t('studio.cameraFront') },
                          { key: 'angle', label: t('studio.cameraAngle') },
                          { key: 'detail', label: t('studio.cameraDetail') },
                          { key: 'engraving', label: t('studio.cameraEngraving') },
                        ] as const
                      ).map((cam) => (
                        <button
                          key={cam.key}
                          type="button"
                          onClick={() => selectCamera(cam.key)}
                          className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-medium transition-colors ${
                            cameraPreset === cam.key
                              ? 'bg-[#E04F2E] text-white'
                              : 'opacity-75 hover:opacity-100'
                          }`}
                        >
                          <Camera className="h-3 w-3 shrink-0" />
                          <span>{cam.label}</span>
                        </button>
                      ))}
                    </div>

                    {/* Exploded Assembly Slider */}
                    <div
                      className={`flex items-center gap-3 rounded-full border px-4 py-2 shadow-lg backdrop-blur-xl ${
                        isDarkLighting
                          ? 'border-white/15 bg-[#0D0E10]/80'
                          : 'border-[#111214]/12 bg-white/88'
                      }`}
                    >
                      <Layers className="h-3.5 w-3.5 text-[#E04F2E]" />
                      <span className="font-mono-tech text-[10px] uppercase tracking-wider">
                        {isZh ? '爆炸拆解' : 'EXPLODE'}
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={Math.round(exploded * 100)}
                        onChange={(e) => setExploded(Number(e.target.value) / 100)}
                        className={`w-24 ${isDarkLighting ? 'aura-slider' : 'aura-slider aura-slider-light'}`}
                      />
                      <span className="w-8 text-right font-mono-tech text-[10px] font-semibold text-[#E04F2E]">
                        {Math.round(exploded * 100)}%
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT: PRECISION CONFIGURATION DECK */}
            <div className="flex flex-col gap-5 lg:col-span-5 xl:col-span-4">
              <div className="rounded-[28px] border border-[#111214]/10 bg-white p-6 shadow-sm sm:p-7">
                {/* 01: Anodized Finishes */}
                <div>
                  <div className="flex items-center justify-between">
                    <h2 className="font-mono-tech text-xs font-semibold uppercase tracking-[0.16em]">
                      01 · {t('studio.finishSection')}
                    </h2>
                    <span className="text-xs font-medium text-[#E04F2E]">
                      {activeFinish ? (isZh ? activeFinish.labelZh : activeFinish.labelEn) : ''}
                    </span>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    {currentProduct.groupedOptions.finish.map((opt) => {
                      const selected = opt.code === activeFinish?.code;
                      const disabled = !opt.inStock;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={disabled}
                          onClick={() => {
                            setFinishCode(opt.code);
                            setSavedShare(null);
                          }}
                          className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition-all ${
                            disabled
                              ? 'cursor-not-allowed border-[#111214]/8 bg-[#F5F4F0]/60 opacity-45'
                              : selected
                                ? 'border-[#111214] bg-[#111214]/[0.03] ring-1 ring-[#111214]'
                                : 'border-[#111214]/10 hover:border-[#111214]/35'
                          }`}
                        >
                          <span
                            className="h-7 w-7 shrink-0 rounded-full border border-[#111214]/20 shadow-inner"
                            style={{ backgroundColor: opt.hexColor || '#8E9299' }}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-semibold">
                              {isZh ? opt.labelZh : opt.labelEn}
                            </div>
                            <div className="mt-0.5 font-mono-tech text-[10px] text-[#8E9299]">
                              {disabled
                                ? t('studio.soldOut')
                                : opt.priceDelta > 0
                                  ? `+¥${opt.priceDelta}`
                                  : t('studio.included')}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="my-6 h-px bg-[#111214]/10" />

                {/* 02: Cushion / Grille */}
                <div>
                  <h2 className="font-mono-tech text-xs font-semibold uppercase tracking-[0.16em]">
                    02 ·{' '}
                    {currentProduct.slug === 'aura-monolith'
                      ? t('studio.cushionSectionMonolith')
                      : t('studio.cushionSectionOne')}
                  </h2>
                  <div className="mt-4 space-y-2">
                    {currentProduct.groupedOptions.cushion.map((opt) => {
                      const selected = opt.code === activeCushion?.code;
                      const disabled = !opt.inStock;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={disabled}
                          onClick={() => {
                            setCushionCode(opt.code);
                            setSavedShare(null);
                          }}
                          className={`flex w-full items-center justify-between rounded-2xl border px-3.5 py-3 text-left transition-all ${
                            disabled
                              ? 'cursor-not-allowed border-[#111214]/8 bg-[#F5F4F0]/60 opacity-45'
                              : selected
                                ? 'border-[#111214] bg-[#111214]/[0.03] ring-1 ring-[#111214]'
                                : 'border-[#111214]/10 hover:border-[#111214]/35'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <span
                              className="h-5 w-5 rounded-full border border-[#111214]/20"
                              style={{ backgroundColor: opt.hexColor || '#333' }}
                            />
                            <span className="text-xs font-medium">
                              {isZh ? opt.labelZh : opt.labelEn}
                            </span>
                          </div>
                          <span className="font-mono-tech text-[11px] text-[#8E9299]">
                            {disabled
                              ? t('studio.soldOut')
                              : opt.priceDelta > 0
                                ? `+¥${opt.priceDelta}`
                                : t('studio.included')}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="my-6 h-px bg-[#111214]/10" />

                {/* 03: Laser Engraving + Typography Switcher */}
                <div>
                  <div className="flex items-center justify-between">
                    <h2 className="font-mono-tech text-xs font-semibold uppercase tracking-[0.16em]">
                      03 · {t('studio.engravingSection')}
                    </h2>
                    <span className="font-mono-tech text-[10px] text-[#8E9299]">
                      {engravingText.length}/16
                    </span>
                  </div>
                  <input
                    type="text"
                    maxLength={16}
                    value={engravingText}
                    onFocus={() => selectCamera('engraving')}
                    onChange={(e) => {
                      setEngravingText(e.target.value.slice(0, 16));
                      setSavedShare(null);
                    }}
                    placeholder={t('studio.engravingPlaceholder')}
                    className="mt-3 w-full rounded-2xl border border-[#111214]/15 bg-[#F5F4F0] px-4 py-3 font-mono-tech text-sm uppercase tracking-[0.16em] focus:border-[#E04F2E] focus:outline-none"
                  />
                  {/* Engraving Font Selector */}
                  <div className="mt-2.5 flex items-center gap-2">
                    {(
                      [
                        { key: 'mono', label: 'MONO TECH' },
                        { key: 'serif', label: 'Editorial Serif' },
                        { key: 'sans', label: 'SYNE SANS' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.key}
                        type="button"
                        onClick={() => {
                          setEngravingFont(f.key);
                          selectCamera('engraving');
                        }}
                        className={`flex-1 rounded-xl border py-1.5 text-[10px] font-medium transition-colors ${
                          engravingFont === f.key
                            ? 'border-[#111214] bg-[#111214] text-white'
                            : 'border-[#111214]/12 text-[#111214]/70 hover:border-[#111214]/35'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  {/* Live 2D Macro Brushed-Metal Engraving Preview Plaque */}
                  <div
                    className="mt-3 rounded-2xl border border-[#111214]/15 px-4 py-3 text-center shadow-inner transition-colors"
                    style={{
                      backgroundColor: activeFinish?.hexColor || '#D4D8DF',
                      color:
                        (activeFinish?.code || '').includes('obsidian') ? '#F5F4F0' : '#111214',
                    }}
                  >
                    <div className="flex items-center justify-center gap-1.5 font-mono-tech text-[9px] uppercase tracking-[0.2em] opacity-65">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#E04F2E]" />
                      <span>
                        {currentProduct.slug === 'aura-monolith'
                          ? 'AURA MONOLITH · 360° ARRAY'
                          : 'AURA BESPOKE · 40MM BE'}
                      </span>
                    </div>
                    <div
                      className={`mt-1 text-base tracking-[0.16em] ${
                        engravingFont === 'serif'
                          ? 'font-serif italic font-semibold'
                          : engravingFont === 'sans'
                            ? 'font-display font-bold'
                            : 'font-mono-tech font-semibold'
                      }`}
                    >
                      {engravingText.trim().toUpperCase() || 'AURA EDITION'}
                    </div>
                  </div>
                </div>

                <div className="my-6 h-px bg-[#111214]/10" />

                {/* 04: Accessories */}
                <div>
                  <h2 className="font-mono-tech text-xs font-semibold uppercase tracking-[0.16em]">
                    04 · {t('studio.accessorySection')}
                  </h2>
                  <div className="mt-4 space-y-2">
                    {currentProduct.groupedOptions.accessory.map((opt) => {
                      const selected = accessoryCodes.includes(opt.code);
                      const disabled = !opt.inStock;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={disabled}
                          onClick={() => toggleAccessory(opt.code, opt.inStock)}
                          className={`flex w-full items-center justify-between rounded-2xl border px-3.5 py-3 text-left transition-all ${
                            disabled
                              ? 'cursor-not-allowed border-[#111214]/8 bg-[#F5F4F0]/60 opacity-45'
                              : selected
                                ? 'border-[#E04F2E] bg-[#E04F2E]/[0.05]'
                                : 'border-[#111214]/10 hover:border-[#111214]/35'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <span
                              className={`flex h-4 w-4 items-center justify-center rounded border ${
                                selected
                                  ? 'border-[#E04F2E] bg-[#E04F2E] text-white'
                                  : 'border-[#111214]/25'
                              }`}
                            >
                              {selected && <Check className="h-3 w-3" />}
                            </span>
                            <span className="text-xs font-medium">
                              {isZh ? opt.labelZh : opt.labelEn}
                            </span>
                          </div>
                          <span className="font-mono-tech text-[11px] text-[#8E9299]">
                            {disabled ? t('studio.soldOut') : `+¥${opt.priceDelta}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* SUMMARY, GALLERY PUBLISH & ACTIONS CARD */}
              <div className="rounded-[28px] border border-[#111214]/12 bg-[#0D0E10] p-6 text-[#F5F4F0] shadow-xl sm:p-7">
                <div className="space-y-2 text-xs text-[#F5F4F0]/65">
                  <div className="flex justify-between">
                    <span>{t('studio.basePrice')}</span>
                    <span className="font-mono-tech">
                      ¥{currentProduct.basePrice.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>{t('studio.optionsPrice')}</span>
                    <span className="font-mono-tech">+¥{optionsPrice.toLocaleString()}</span>
                  </div>
                  {appliedPromo && (
                    <div className="flex justify-between text-[#E04F2E]">
                      <span>VIP {appliedPromo.code}</span>
                      <span className="font-mono-tech">-¥{appliedPromo.discountAmount}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>{t('studio.leadTime')}</span>
                    <span className="text-right text-[#F5F4F0]/85">{leadTimeText}</span>
                  </div>
                </div>

                <div className="my-5 flex items-baseline justify-between border-y border-white/10 py-4">
                  <div>
                    <div className="text-sm font-medium">{t('studio.totalPrice')}</div>
                    <div className="mt-0.5 font-mono-tech text-[11px] text-[#8E9299]">
                      {isZh
                        ? `支持 12 期 0 息 · 约 ¥${monthlyPayment}/月`
                        : `0% APR · ¥${monthlyPayment}/mo for 12 mos`}
                    </div>
                  </div>
                  <span className="font-mono-tech text-3xl font-bold text-white">
                    ¥{finalPrice.toLocaleString()}
                  </span>
                </div>

                {/* Publish to Gallery Toggle */}
                <div className="mb-4 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 text-xs">
                  <label className="flex cursor-pointer items-center justify-between gap-2">
                    <span className="text-[#F5F4F0]/85">
                      {isZh ? '同步发布到社区灵感画廊' : 'Publish build to Community Gallery'}
                    </span>
                    <input
                      type="checkbox"
                      checked={publishToGallery}
                      onChange={(e) => setPublishToGallery(e.target.checked)}
                      className="h-4 w-4 accent-[#E04F2E]"
                    />
                  </label>
                  {publishToGallery && (
                    <input
                      type="text"
                      value={creatorName}
                      onChange={(e) => setCreatorName(e.target.value)}
                      placeholder={isZh ? '署名（选填，如：林辰 · 上海）' : 'Creator signature (optional)'}
                      className="mt-2.5 w-full rounded-xl border border-white/12 bg-[#0D0E10] px-3 py-2 text-xs text-white placeholder:text-[#8E9299] focus:border-[#E04F2E] focus:outline-none"
                    />
                  )}
                </div>

                {savedShare && (
                  <div className="mb-4 flex items-center justify-between rounded-2xl border border-white/15 bg-white/[0.05] px-4 py-2.5 text-xs">
                    <div>
                      <div className="font-mono-tech text-[10px] uppercase tracking-wider text-[#8E9299]">
                        {t('studio.shareCodeLabel')}
                      </div>
                      <div className="font-mono-tech text-sm font-semibold text-[#E04F2E]">
                        {savedShare.shareCode}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const url = `${window.location.origin}/studio?code=${savedShare.shareCode}`;
                        navigator.clipboard?.writeText(url).catch(() => {});
                        setCopiedShare(true);
                        window.setTimeout(() => setCopiedShare(false), 2500);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1 text-[11px] hover:bg-white/10"
                    >
                      {copiedShare ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                          <span>{t('studio.shareCopied')}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>URL</span>
                        </>
                      )}
                    </button>
                  </div>
                )}

                <div className="flex flex-col gap-3">
                  <button
                    type="button"
                    disabled={hasOutOfStockSelection}
                    onClick={() => {
                      setReceipt(null);
                      setFormError(null);
                      setDrawerOpen(true);
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-[#E04F2E] px-6 py-3.5 text-sm font-semibold text-white shadow-[0_12px_32px_rgba(224,79,46,0.38)] transition-all hover:bg-[#c94122] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <PackageCheck className="h-4 w-4" />
                    <span>{t('studio.reserveNow')}</span>
                  </button>

                  <button
                    type="button"
                    disabled={savingShare || hasOutOfStockSelection}
                    onClick={handleGenerateShare}
                    className="flex w-full items-center justify-center gap-2 rounded-full border border-white/20 bg-white/[0.04] px-6 py-3 text-xs font-medium text-[#F5F4F0] transition-colors hover:border-white/45 hover:bg-white/[0.09] disabled:opacity-45"
                  >
                    {savingShare ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Link2 className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {savingShare
                        ? t('studio.sharing')
                        : copiedShare
                          ? t('studio.shareCopied')
                          : t('studio.generateShare')}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* RESERVATION DRAWER WITH VIP PROMO CODE & METALLIC PASS RECEIPT */}
      <AnimatePresence>
        {drawerOpen && currentProduct && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              className="absolute inset-0 bg-[#0D0E10]/70 backdrop-blur-sm"
            />

            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 flex h-full w-full max-w-lg flex-col overflow-y-auto bg-[#F5F4F0] p-6 shadow-2xl sm:p-8"
            >
              <div className="flex items-start justify-between border-b border-[#111214]/10 pb-5">
                <div>
                  <div className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#E04F2E]">
                    AURA BESPOKE RESERVATION
                  </div>
                  <h2 className="mt-1 font-display text-2xl font-bold text-[#111214]">
                    {receipt ? t('studio.receiptTitle') : t('studio.drawerTitle')}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded-full border border-[#111214]/15 p-2 hover:bg-[#111214]/5"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {receipt ? (
                <div className="mt-6 flex flex-1 flex-col justify-between">
                  <div>
                    <p className="text-sm text-[#111214]/70">{t('studio.receiptSubtitle')}</p>
                    <div className="mt-6 overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-[#1B1D22] via-[#0D0E10] to-[#23262D] p-6 text-[#F5F4F0] shadow-2xl">
                      <div className="flex items-center justify-between">
                        <span className="font-display text-base font-bold tracking-[0.24em]">
                          AURA
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E04F2E]/20 px-3 py-1 font-mono-tech text-[10px] text-[#E04F2E]">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#E04F2E]" />
                          CONFIRMED
                        </span>
                      </div>

                      <div className="mt-6">
                        <div className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#8E9299]">
                          {t('studio.orderNo')}
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-2">
                          <span className="font-mono-tech text-xl font-bold tracking-wider text-white">
                            {receipt.orderNo}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(receipt.orderNo).catch(() => {});
                              setCopiedOrderNo(true);
                              window.setTimeout(() => setCopiedOrderNo(false), 2000);
                            }}
                            className="rounded-full border border-white/20 px-3 py-1 font-mono-tech text-[10px] hover:bg-white/10"
                          >
                            {copiedOrderNo ? 'COPIED' : t('studio.copyOrderNo')}
                          </button>
                        </div>
                      </div>

                      <div className="mt-6 space-y-2.5 border-t border-white/10 pt-5 text-xs">
                        <div className="flex justify-between">
                          <span className="text-[#8E9299]">MODEL</span>
                          <span>
                            {isZh ? receipt.config.productNameZh : receipt.config.productNameEn}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#8E9299]">ENGRAVING</span>
                          <span className="font-mono-tech text-[#E04F2E]">
                            {receipt.config.engravingText || '—'}
                          </span>
                        </div>
                        {receipt.discountAmount > 0 && (
                          <div className="flex justify-between text-emerald-400">
                            <span>PROMO ({receipt.promoCode})</span>
                            <span className="font-mono-tech">-¥{receipt.discountAmount}</span>
                          </div>
                        )}
                        <div className="flex justify-between border-t border-white/10 pt-3 text-sm font-semibold">
                          <span>TOTAL PAID / RESERVED</span>
                          <span className="font-mono-tech">
                            ¥{receipt.totalPrice.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-8 flex flex-col gap-3">
                    <Link
                      to={`/track?orderNo=${encodeURIComponent(receipt.orderNo)}&email=${encodeURIComponent(receipt.customerEmail)}`}
                      className="rounded-full bg-[#E04F2E] px-6 py-3.5 text-center text-sm font-semibold text-white hover:bg-[#c94122]"
                    >
                      {t('studio.trackThisOrder')}
                    </Link>
                    <button
                      type="button"
                      onClick={() => setDrawerOpen(false)}
                      className="rounded-full border border-[#111214]/15 px-6 py-3 text-xs font-medium text-[#111214]"
                    >
                      {t('studio.continueStudio')}
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmitReservation} className="mt-5 flex flex-1 flex-col">
                  {/* Build Summary + Promo Code */}
                  <div className="rounded-2xl border border-[#111214]/10 bg-white p-4 text-xs">
                    <div className="flex items-center justify-between font-semibold text-[#111214]">
                      <span>{isZh ? currentProduct.nameZh : currentProduct.nameEn}</span>
                      <span className="font-mono-tech text-sm">
                        ¥{finalPrice.toLocaleString()}
                      </span>
                    </div>
                    <div className="mt-1.5 text-[#111214]/65">
                      {activeFinish ? (isZh ? activeFinish.labelZh : activeFinish.labelEn) : ''} ·{' '}
                      {activeCushion ? (isZh ? activeCushion.labelZh : activeCushion.labelEn) : ''}
                    </div>

                    {/* VIP Promo Input */}
                    <div className="mt-3.5 border-t border-[#111214]/8 pt-3">
                      <div className="mb-2 flex items-center justify-between">
                        <span className="font-mono-tech text-[10px] text-[#8E9299]">
                          {isZh ? 'VIP 礼遇优惠码' : 'VIP PRIVILEGE CODE'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setPromoInput('AURA2026')}
                          className="font-mono-tech text-[10px] font-semibold text-[#E04F2E] underline underline-offset-2 hover:opacity-80"
                        >
                          {isZh ? '一键填入 AURA2026 (-¥300)' : 'Use AURA2026 (-¥300)'}
                        </button>
                      </div>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Tag className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8E9299]" />
                          <input
                            type="text"
                            value={promoInput}
                            onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                            placeholder={isZh ? '输入 VIP 优惠码（如 AURA2026）' : 'VIP Promo (e.g. AURA2026)'}
                            className="w-full rounded-xl border border-[#111214]/15 bg-[#F5F4F0] py-2 pl-9 pr-3 font-mono-tech text-xs uppercase focus:border-[#E04F2E] focus:outline-none"
                          />
                        </div>
                        <button
                          type="button"
                          disabled={validatingPromo}
                          onClick={handleApplyPromo}
                          className="rounded-xl bg-[#111214] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#E04F2E]"
                        >
                          {validatingPromo ? '...' : isZh ? '核销' : 'Apply'}
                        </button>
                      </div>
                      {appliedPromo && (
                        <div className="mt-2 font-mono-tech text-[11px] text-emerald-700">
                          ✓ {isZh ? appliedPromo.labelZh : appliedPromo.labelEn}
                        </div>
                      )}
                      {promoError && (
                        <div className="mt-2 text-[11px] text-red-600">{promoError}</div>
                      )}
                    </div>
                  </div>

                  {formError && (
                    <div className="mt-4 rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-xs text-red-700">
                      {formError}
                    </div>
                  )}

                  <div className="mt-4 space-y-3.5">
                    <div>
                      <label className="text-xs font-medium">{t('studio.customerName')} *</label>
                      <input
                        type="text"
                        required
                        value={formValues.customerName}
                        onChange={(e) =>
                          setFormValues((v) => ({ ...v, customerName: e.target.value }))
                        }
                        className="mt-1 w-full rounded-xl border border-[#111214]/15 bg-white px-4 py-2.5 text-sm focus:border-[#E04F2E] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium">{t('studio.customerEmail')} *</label>
                      <input
                        type="email"
                        required
                        value={formValues.customerEmail}
                        onChange={(e) =>
                          setFormValues((v) => ({ ...v, customerEmail: e.target.value }))
                        }
                        className="mt-1 w-full rounded-xl border border-[#111214]/15 bg-white px-4 py-2.5 text-sm focus:border-[#E04F2E] focus:outline-none"
                      />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="text-xs font-medium">{t('studio.customerPhone')} *</label>
                        <input
                          type="tel"
                          required
                          value={formValues.customerPhone}
                          onChange={(e) =>
                            setFormValues((v) => ({ ...v, customerPhone: e.target.value }))
                          }
                          className="mt-1 w-full rounded-xl border border-[#111214]/15 bg-white px-4 py-2.5 text-sm focus:border-[#E04F2E] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-medium">{t('studio.shippingCity')} *</label>
                        <input
                          type="text"
                          required
                          value={formValues.shippingCity}
                          onChange={(e) =>
                            setFormValues((v) => ({ ...v, shippingCity: e.target.value }))
                          }
                          className="mt-1 w-full rounded-xl border border-[#111214]/15 bg-white px-4 py-2.5 text-sm focus:border-[#E04F2E] focus:outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-medium">{t('studio.note')}</label>
                      <textarea
                        rows={2}
                        value={formValues.note}
                        onChange={(e) => setFormValues((v) => ({ ...v, note: e.target.value }))}
                        placeholder={t('studio.notePlaceholder')}
                        className="mt-1 w-full rounded-xl border border-[#111214]/15 bg-white px-4 py-2.5 text-sm focus:border-[#E04F2E] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="mt-auto pt-5">
                    <button
                      type="submit"
                      disabled={submittingOrder}
                      className="flex w-full items-center justify-center gap-2 rounded-full bg-[#E04F2E] px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#c94122] disabled:opacity-50"
                    >
                      {submittingOrder && <Loader2 className="h-4 w-4 animate-spin" />}
                      <span>
                        {submittingOrder ? t('studio.submitting') : t('studio.submitReservation')}
                      </span>
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
