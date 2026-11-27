import { motion } from 'framer-motion';
import { Activity, Microscope, Waves } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

type CurveMode = 'beryllium' | 'harman' | 'anc';

const CURVE_PATHS: Record<CurveMode, { primary: string; reference: string; labelZh: string; labelEn: string; metricZh: string; metricEn: string }> = {
  beryllium: {
    primary: 'M 20 148 C 80 120, 145 108, 220 112 C 300 116, 370 102, 440 84 C 500 70, 560 92, 620 98',
    reference: 'M 20 162 C 95 148, 170 135, 250 132 C 330 128, 410 124, 490 134 C 545 142, 585 152, 620 164',
    labelZh: 'AURA 40mm 纯铍振膜参考曲线 (±1.2dB)',
    labelEn: 'AURA 40mm Pure Beryllium Reference (±1.2dB)',
    metricZh: '频宽 4Hz – 48,000Hz · 瞬态响应 3.4x',
    metricEn: '4Hz – 48,000Hz · 3.4x Transient Velocity',
  },
  harman: {
    primary: 'M 20 130 C 80 98, 150 94, 230 110 C 310 122, 390 100, 465 76 C 525 60, 575 88, 620 104',
    reference: 'M 20 148 C 80 120, 145 108, 220 112 C 300 116, 370 102, 440 84 C 500 70, 560 92, 620 98',
    labelZh: '温暖黑胶音乐厅曲线 (低频 +3.5dB)',
    labelEn: 'Warm Concert Hall Signature (+3.5dB Sub)',
    metricZh: '低频饱满度 +3.5dB · 丝滑人声中频',
    metricEn: '+3.5dB Sub Extension · Lush Vocal Midrange',
  },
  anc: {
    primary: 'M 20 34 C 85 38, 150 42, 230 58 C 310 78, 395 112, 485 138 C 545 152, 585 162, 620 168',
    reference: 'M 20 124 C 95 126, 185 128, 290 132 C 390 138, 495 148, 620 166',
    labelZh: '48dB 混合自适应降噪衰减谱 (vs 普通被动隔噪)',
    labelEn: '48dB Hybrid Adaptive ANC Attenuation (vs Passive)',
    metricZh: '50–400Hz 机舱低频最高衰减 -48.2dB',
    metricEn: 'Peak -48.2dB Cabin Low-Band Cancellation',
  },
};

const MATERIALS = [
  {
    id: 'al6061',
    code: 'AL-6061-T6',
    titleZh: '航空级阳极氧化铝',
    titleEn: 'Aerospace 6061-T6 Aluminum',
    specZh: '180# 锆砂微珠喷砂 · 18μm 致密氧化层',
    specEn: '180# Zirconia Bead-Blast · 18μm Anodized Layer',
    density: '2.70 g/cm³',
    damping: '94.2%',
    tolerance: '±0.01 mm',
    descZh: '整块实心铝锭经 142 分钟 5 轴 CNC 切削成型，消除拼接缝隙带来的高频腔体谐振，赋予如矿石般温润细腻的微哑触感。',
    descEn: 'Milled for 142 minutes from solid billet aluminum to eliminate seam resonance, finished with an ultra-fine satin mineral sheen.',
    swatch:
      'repeating-linear-gradient(115deg, rgba(255,255,255,0.09) 0px, rgba(255,255,255,0.09) 1px, transparent 1px, transparent 4px), linear-gradient(135deg, #D5D9E0 0%, #8E9299 52%, #C5CAD2 100%)',
  },
  {
    id: 'beryllium',
    code: 'BE-40MM-DOME',
    titleZh: '99.4% 纯铍声学振膜',
    titleEn: '99.4% Pure Beryllium Dome',
    specZh: '声速 12,890 m/s · 质量仅 0.082g',
    specEn: '12,890 m/s Wave Speed · 0.082g Moving Mass',
    density: '1.85 g/cm³',
    damping: '99.1%',
    tolerance: '±0.002 mm',
    descZh: '纯铍的刚性重量比是钛金属的 4 倍，能在 48,000Hz 极高频下仍保持近乎完美的活塞运动，杜绝分割振动失真。',
    descEn: 'Four times stiffer per gram than titanium, maintaining pure pistonic motion all the way to 48kHz without breakup distortion.',
    swatch:
      'radial-gradient(circle at 35% 35%, #FFFFFF 0%, #B8BFC9 35%, #4A4E57 75%, #1D1F24 100%)',
  },
  {
    id: 'lambskin',
    code: 'ANILINE-NORDIC',
    titleZh: '北欧苯胺全粒面小羊皮',
    titleEn: 'Nordic Full-Grain Aniline Lambskin',
    specZh: '0.65mm 柔韧皮层 · 多密度记忆声学绵',
    specEn: '0.65mm Supple Grain · Multi-Density Acoustic Foam',
    density: '0.54 g/cm³',
    damping: '88.6%',
    tolerance: 'Magnetic Fit',
    descZh: '拒绝合成涂层闷热感，保留天然毛孔透气纹理；内部声学海绵随体温贴合耳廓，实现 26dB 零压迫被动隔噪密封。',
    descEn: 'Breathable uncoated natural grain wrapped around thermally adaptive acoustic foam for a zero-fatigue 26dB passive seal.',
    swatch:
      'radial-gradient(circle at 2px 2px, rgba(0,0,0,0.12) 1px, transparent 0), linear-gradient(135deg, #D7C6B1 0%, #A9937B 60%, #8A735B 100%)',
  },
  {
    id: 'kvadrat',
    code: 'KVADRAT-ACOUSTIC',
    titleZh: '丹麦 Kvadrat 声学精织面料',
    titleEn: 'Danish Kvadrat Acoustic Weave',
    specZh: '92.8% 高频声学透声率 · 三股混纺',
    specEn: '92.8% High-Freq Transparency · 3-Ply Weave',
    density: '0.41 g/cm³',
    damping: '96.4%',
    tolerance: 'Acoustic Zero-Loss',
    descZh: '与丹麦织物工坊联合研发的开放式声学纹理，既具备北欧建筑家居的雕塑温润感，又能让高频泛音无损穿透。',
    descEn: 'Co-developed in Denmark for zero acoustic impedance—bringing warm architectural tactility without attenuating high harmonics.',
    swatch:
      'repeating-linear-gradient(0deg, rgba(255,255,255,0.12) 0px, rgba(255,255,255,0.12) 2px, transparent 2px, transparent 5px), repeating-linear-gradient(90deg, rgba(0,0,0,0.22) 0px, rgba(0,0,0,0.22) 2px, transparent 2px, transparent 5px), #676B73',
  },
];

export function AcousticBlueprints() {
  const { i18n } = useTranslation();
  const isZh = i18n.language === 'zh';
  const [curveMode, setCurveMode] = useState<CurveMode>('beryllium');
  const [selectedMatId, setSelectedMatId] = useState<string>('al6061');

  const activeCurve = CURVE_PATHS[curveMode];
  const activeMat = MATERIALS.find((m) => m.id === selectedMatId) || MATERIALS[0];

  return (
    <section className="aura-grid-light border-y border-[#111214]/10 bg-[#EAE7DF] py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 font-mono-tech text-xs uppercase tracking-[0.22em] text-[#E04F2E]">
              <Activity className="h-3.5 w-3.5" />
              <span>{isZh ? 'ACT 02 · 声学实验室测绘与材质显微镜' : 'ACT 02 · ACOUSTIC TELEMETRY & MATERIAL MICROSCOPE'}</span>
            </span>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-[#111214] sm:text-5xl">
              {isZh ? '用数据与微观触感，定义参考级声学' : 'Measured in Anechoic Silence, Crafted to Touch'}
            </h2>
          </div>
          <p className="max-w-md text-xs leading-relaxed text-[#111214]/65 sm:text-sm">
            {isZh
              ? '每一台出厂的 AURA 旗舰设备均随附独立声学测绘曲线。点击下方切换频响模式与微观材质样本。'
              : 'Every commissioned AURA instrument ships with an individual calibration certificate. Inspect live curves and micro-materials below.'}
          </p>
        </div>

        {/* Asymmetric Bento Grid */}
        <div className="mt-14 grid gap-6 lg:grid-cols-12">
          {/* Left: Interactive Frequency & ANC Telemetry Plot */}
          <div className="flex flex-col justify-between rounded-[32px] border border-[#111214]/12 bg-[#0D0E10] p-6 text-[#F5F4F0] shadow-2xl sm:p-8 lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[#8E9299]">
                  <Waves className="h-3.5 w-3.5 text-[#E04F2E]" />
                  <span>ANECHOIC CHAMBER PLOT · GRAS 45CA</span>
                </div>
                <div className="flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] p-1">
                  {(
                    [
                      { key: 'beryllium', zh: '纯铍基准', en: 'Reference' },
                      { key: 'harman', zh: '音乐厅暖声', en: 'Concert' },
                      { key: 'anc', zh: '48dB 降噪谱', en: 'ANC Curve' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setCurveMode(item.key)}
                      className={`rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
                        curveMode === item.key
                          ? 'bg-[#E04F2E] text-white'
                          : 'text-[#F5F4F0]/65 hover:text-white'
                      }`}
                    >
                      {isZh ? item.zh : item.en}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-6 rounded-2xl border border-white/10 bg-[#131519] p-4">
                <svg viewBox="0 0 640 210" className="h-52 w-full">
                  <defs>
                    <linearGradient id="auraCurveFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#E04F2E" stopOpacity="0.34" />
                      <stop offset="100%" stopColor="#E04F2E" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>
                  {/* Grid Lines */}
                  {[40, 80, 120, 160].map((y) => (
                    <line
                      key={y}
                      x1="20"
                      y1={y}
                      x2="620"
                      y2={y}
                      stroke="rgba(245,244,240,0.08)"
                      strokeDasharray="3 5"
                    />
                  ))}
                  {[20, 140, 260, 380, 500, 620].map((x) => (
                    <line
                      key={x}
                      x1={x}
                      y1="20"
                      x2={x}
                      y2="180"
                      stroke="rgba(245,244,240,0.07)"
                    />
                  ))}

                  {/* Comparison Dashed Curve */}
                  <motion.path
                    key={`ref-${curveMode}`}
                    d={activeCurve.reference}
                    fill="none"
                    stroke="rgba(245,244,240,0.32)"
                    strokeWidth="1.5"
                    strokeDasharray="5 5"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.7 }}
                  />

                  {/* Primary Shaded Area */}
                  <path
                    d={`${activeCurve.primary} L 620 185 L 20 185 Z`}
                    fill="url(#auraCurveFill)"
                  />

                  {/* Primary Precision Curve */}
                  <motion.path
                    key={`pri-${curveMode}`}
                    d={activeCurve.primary}
                    fill="none"
                    stroke="#E04F2E"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
                  />

                  {/* Axis Labels */}
                  {['20Hz', '100Hz', '500Hz', '2kHz', '10kHz', '48kHz'].map((lbl, idx) => (
                    <text
                      key={lbl}
                      x={20 + idx * 120}
                      y="200"
                      fill="#8E9299"
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                      textAnchor={idx === 0 ? 'start' : idx === 5 ? 'end' : 'middle'}
                    >
                      {lbl}
                    </text>
                  ))}
                </svg>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
              <div>
                <div className="text-sm font-semibold text-white">
                  {isZh ? activeCurve.labelZh : activeCurve.labelEn}
                </div>
                <div className="mt-1 font-mono-tech text-xs text-[#E04F2E]">
                  {isZh ? activeCurve.metricZh : activeCurve.metricEn}
                </div>
              </div>
              <div className="flex items-center gap-4 font-mono-tech text-[10px] text-[#8E9299]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-4 bg-[#E04F2E]" /> AURA
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-4 border-t border-dashed border-white/40" />{' '}
                  {isZh ? '行业基准' : 'INDUSTRY AVG'}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Interactive Material Swatch Microscope */}
          <div className="flex flex-col justify-between rounded-[32px] border border-[#111214]/12 bg-[#F5F4F0] p-6 shadow-sm sm:p-8 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[#8E9299]">
                  <Microscope className="h-3.5 w-3.5 text-[#E04F2E]" />
                  <span>{isZh ? '材质显微镜 · 40X' : 'MATERIAL MICROSCOPE · 40X'}</span>
                </span>
                <span className="font-mono-tech text-[10px] font-semibold text-[#E04F2E]">
                  {activeMat.code}
                </span>
              </div>

              {/* Magnified Macro Swatch Lens */}
              <div
                className="relative mt-5 h-44 w-full overflow-hidden rounded-2xl border border-[#111214]/12 shadow-inner transition-all duration-500"
                style={{
                  backgroundImage: activeMat.swatch,
                  backgroundSize: activeMat.id === 'lambskin' ? '8px 8px, 100% 100%' : 'cover',
                }}
              >
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_45%,rgba(13,14,16,0.28)_100%)]" />
                <div className="absolute left-3.5 top-3.5 rounded-full bg-[#0D0E10]/80 px-3 py-1 font-mono-tech text-[10px] text-[#F5F4F0] backdrop-blur-md">
                  {isZh ? activeMat.specZh : activeMat.specEn}
                </div>
                <div className="absolute bottom-3.5 right-3.5 flex gap-2">
                  <span className="rounded-lg bg-[#0D0E10]/75 px-2.5 py-1 font-mono-tech text-[10px] text-[#F5F4F0] backdrop-blur-md">
                    ρ {activeMat.density}
                  </span>
                  <span className="rounded-lg bg-[#E04F2E]/90 px-2.5 py-1 font-mono-tech text-[10px] text-white">
                    {activeMat.tolerance}
                  </span>
                </div>
              </div>

              <h3 className="mt-5 font-display text-xl font-bold text-[#111214]">
                {isZh ? activeMat.titleZh : activeMat.titleEn}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#111214]/70 sm:text-sm">
                {isZh ? activeMat.descZh : activeMat.descEn}
              </p>
            </div>

            {/* Material Selector Tabs */}
            <div className="mt-6 grid grid-cols-2 gap-2 border-t border-[#111214]/10 pt-5">
              {MATERIALS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMatId(m.id)}
                  className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition-all ${
                    m.id === activeMat.id
                      ? 'border-[#111214] bg-[#111214] text-[#F5F4F0]'
                      : 'border-[#111214]/12 bg-white text-[#111214]/75 hover:border-[#111214]/35'
                  }`}
                >
                  <span
                    className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/30"
                    style={{ backgroundImage: m.swatch }}
                  />
                  <span className="truncate">{isZh ? m.titleZh : m.titleEn}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
