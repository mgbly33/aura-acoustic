import {
  CloudRain,
  Disc3,
  Headphones,
  Music,
  Plane,
  Radio,
  ShieldCheck,
  TrainFront,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useInView } from 'framer-motion';
import { observeCanvasSize } from '../lib/observeCanvasSize';
import { useTranslation } from 'react-i18next';

type SceneKey = 'cabin' | 'rain' | 'hall' | 'metro' | 'anechoic';
type TrackKey = 'piano' | 'bass' | 'harp';
type SignatureKey = 'studio' | 'vinyl' | 'night' | 'vocal';

interface AudioEngineRefs {
  ctx: AudioContext;
  analyser: AnalyserNode;
  noiseGain: GainNode;
  noiseFilter: BiquadFilterNode;
  humGain: GainNode;
  musicGain: GainNode;
  reverbGain: GainNode;
  eqBands: BiquadFilterNode[];
  pannerL: StereoPannerNode;
  pannerR: StereoPannerNode;
  noteTimer: number;
  noiseSource: AudioBufferSourceNode;
  oscHum1: OscillatorNode;
  oscHum2: OscillatorNode;
  trackRef: { current: TrackKey };
}

const SIGNATURES: Record<SignatureKey, { zh: string; en: string; bands: [number, number, number, number, number] }> = {
  studio: { zh: '纯铍母带参考', en: 'Studio Reference', bands: [1, 0, 0, 1, 2] },
  vinyl: { zh: '温暖黑胶', en: 'Warm Vinyl', bands: [4, 2, 0, -1, -2] },
  night: { zh: '深夜低频氛围', en: 'Late Night Sub', bands: [6, 2, -1, 1, 2] },
  vocal: { zh: '通透人声剧场', en: 'Vocal Presence', bands: [-1, 1, 4, 3, 2] },
};

const BAND_FREQS = [60, 230, 1000, 3600, 10000];
const BAND_LABELS = ['60Hz', '230Hz', '1kHz', '3.6kHz', '10kHz'];

export function AcousticLab() {
  const { t, i18n } = useTranslation();
  const isZh = i18n.language === 'zh';

  const [isPlaying, setIsPlaying] = useState(false);
  const [scene, setScene] = useState<SceneKey>('cabin');
  const [track, setTrack] = useState<TrackKey>('piano');
  const [signature, setSignature] = useState<SignatureKey>('studio');
  const [ancDepth, setAncDepth] = useState(84);
  const [abBypass, setAbBypass] = useState(false);
  const [spatialWidth, setSpatialWidth] = useState(70);
  const [eqGains, setEqGains] = useState<[number, number, number, number, number]>([1, 0, 0, 1, 2]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const scopeVisible = useInView(canvasRef);
  const engineRef = useRef<AudioEngineRefs | null>(null);
  const trackStateRef = useRef<TrackKey>(track);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    trackStateRef.current = track;
    if (engineRef.current) {
      engineRef.current.trackRef.current = track;
    }
  }, [track]);

  const effectiveAnc = abBypass ? 0 : ancDepth;

  const applyAcousticParameters = useCallback(
    (
      eng: AudioEngineRefs,
      nextScene: SceneKey,
      nextAnc: number,
      nextSpatial: number,
      gains: [number, number, number, number, number]
    ) => {
      const now = eng.ctx.currentTime;
      const ancFactor = 1 - nextAnc / 100;
      const smoothFloor = 0.01 + Math.pow(ancFactor, 1.85) * 0.99;

      if (nextScene === 'cabin') {
        eng.noiseFilter.type = 'lowpass';
        eng.noiseFilter.frequency.setTargetAtTime(210 + ancFactor * 440, now, 0.05);
        eng.noiseGain.gain.setTargetAtTime(0.4 * smoothFloor, now, 0.05);
        eng.humGain.gain.setTargetAtTime(0.18 * smoothFloor, now, 0.05);
        eng.reverbGain.gain.setTargetAtTime(0.16, now, 0.05);
      } else if (nextScene === 'rain') {
        eng.noiseFilter.type = 'bandpass';
        eng.noiseFilter.frequency.setTargetAtTime(950 + ancFactor * 2600, now, 0.05);
        eng.noiseFilter.Q.setTargetAtTime(0.55, now, 0.05);
        eng.noiseGain.gain.setTargetAtTime(0.34 * smoothFloor, now, 0.05);
        eng.humGain.gain.setTargetAtTime(0.015 * smoothFloor, now, 0.05);
        eng.reverbGain.gain.setTargetAtTime(0.24, now, 0.05);
      } else if (nextScene === 'metro') {
        eng.noiseFilter.type = 'bandpass';
        eng.noiseFilter.frequency.setTargetAtTime(360 + ancFactor * 900, now, 0.05);
        eng.noiseFilter.Q.setTargetAtTime(0.85, now, 0.05);
        eng.noiseGain.gain.setTargetAtTime(0.45 * smoothFloor, now, 0.05);
        eng.humGain.gain.setTargetAtTime(0.22 * smoothFloor, now, 0.05);
        eng.reverbGain.gain.setTargetAtTime(0.14, now, 0.05);
      } else if (nextScene === 'hall') {
        eng.noiseFilter.type = 'lowpass';
        eng.noiseFilter.frequency.setTargetAtTime(600 + ancFactor * 1200, now, 0.05);
        eng.noiseGain.gain.setTargetAtTime(0.14 * smoothFloor, now, 0.05);
        eng.humGain.gain.setTargetAtTime(0.02 * smoothFloor, now, 0.05);
        eng.reverbGain.gain.setTargetAtTime(0.48 + (nextSpatial / 100) * 0.28, now, 0.05);
      } else {
        // anechoic pure silence
        eng.noiseGain.gain.setTargetAtTime(0.005, now, 0.05);
        eng.humGain.gain.setTargetAtTime(0.002, now, 0.05);
        eng.reverbGain.gain.setTargetAtTime(0.08, now, 0.05);
      }

      eng.musicGain.gain.setTargetAtTime(0.27 + (nextAnc / 100) * 0.1, now, 0.05);
      eng.eqBands.forEach((node, idx) => {
        node.gain.setTargetAtTime(gains[idx] ?? 0, now, 0.04);
      });

      const spread = (nextSpatial / 100) * 0.88;
      eng.pannerL.pan.setTargetAtTime(-spread, now, 0.05);
      eng.pannerR.pan.setTargetAtTime(spread, now, 0.05);
    },
    []
  );

  const stopAudio = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    window.clearInterval(eng.noteTimer);
    try {
      eng.noiseSource.stop();
      eng.oscHum1.stop();
      eng.oscHum2.stop();
    } catch {
      // ignore
    }
    eng.ctx.close().catch(() => {});
    engineRef.current = null;
    setIsPlaying(false);
  }, []);

  const startAudio = useCallback(async () => {
    if (engineRef.current) return;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') await ctx.resume();

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.85;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.82;

    // 5-band parametric EQ
    const eqBands = BAND_FREQS.map((freq, idx) => {
      const f = ctx.createBiquadFilter();
      f.type = idx === 0 ? 'lowshelf' : idx === BAND_FREQS.length - 1 ? 'highshelf' : 'peaking';
      f.frequency.value = freq;
      f.Q.value = 1.1;
      return f;
    });

    for (let i = 0; i < eqBands.length - 1; i++) {
      eqBands[i].connect(eqBands[i + 1]);
    }
    eqBands[eqBands.length - 1].connect(masterGain);
    masterGain.connect(analyser);
    analyser.connect(ctx.destination);

    // Pink noise buffer
    const bufferSize = ctx.sampleRate * 3;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
      b6 = white * 0.115926;
    }

    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    noiseSource.loop = true;

    const noiseFilter = ctx.createBiquadFilter();
    const noiseGain = ctx.createGain();
    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(eqBands[0]);
    noiseSource.start();

    // Low-end engine / metro turbine oscillators
    const oscHum1 = ctx.createOscillator();
    oscHum1.type = 'sine';
    oscHum1.frequency.value = 84;
    const oscHum2 = ctx.createOscillator();
    oscHum2.type = 'triangle';
    oscHum2.frequency.value = 168;
    const humFilter = ctx.createBiquadFilter();
    humFilter.type = 'lowpass';
    humFilter.frequency.value = 210;
    const humGain = ctx.createGain();
    oscHum1.connect(humFilter);
    oscHum2.connect(humFilter);
    humFilter.connect(humGain);
    humGain.connect(eqBands[0]);
    oscHum1.start();
    oscHum2.start();

    // Reference music synth with stereo delay
    const musicGain = ctx.createGain();
    const pannerL = ctx.createStereoPanner();
    const pannerR = ctx.createStereoPanner();
    const delayL = ctx.createDelay(0.5);
    delayL.delayTime.value = 0.22;
    const delayR = ctx.createDelay(0.5);
    delayR.delayTime.value = 0.34;
    const reverbGain = ctx.createGain();

    musicGain.connect(eqBands[0]);
    musicGain.connect(delayL);
    musicGain.connect(delayR);
    delayL.connect(pannerL);
    delayR.connect(pannerR);
    pannerL.connect(reverbGain);
    pannerR.connect(reverbGain);
    reverbGain.connect(eqBands[0]);

    const melodies: Record<TrackKey, number[]> = {
      piano: [261.63, 329.63, 392.0, 493.88, 587.33, 493.88, 392.0, 329.63],
      bass: [65.41, 65.41, 82.41, 98.0, 73.42, 73.42, 87.31, 98.0],
      harp: [523.25, 659.25, 783.99, 987.77, 1046.5, 987.77, 783.99, 659.25],
    };

    const trackRef = { current: trackStateRef.current };
    let step = 0;

    const triggerNote = () => {
      if (ctx.state !== 'running') return;
      const now = ctx.currentTime;
      const activeTrack = trackRef.current;
      const seq = melodies[activeTrack];
      const freq = seq[step % seq.length];
      step += 1;

      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const env = ctx.createGain();

      osc.type = activeTrack === 'bass' ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * (activeTrack === 'bass' ? 1.5 : 2), now);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = activeTrack === 'bass' ? 420 : activeTrack === 'harp' ? 4800 : 2400;

      const overtoneGain = ctx.createGain();
      overtoneGain.gain.setValueAtTime(activeTrack === 'harp' ? 0.22 : 0.12, now);
      overtoneGain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(activeTrack === 'bass' ? 0.34 : 0.28, now + 0.03);
      env.gain.exponentialRampToValueAtTime(0.0008, now + 1.25);

      osc.connect(filter);
      overtone.connect(overtoneGain);
      overtoneGain.connect(filter);
      filter.connect(env);
      env.connect(musicGain);

      osc.start(now);
      overtone.start(now);
      osc.stop(now + 1.3);
      overtone.stop(now + 1.3);
    };

    triggerNote();
    const noteTimer = window.setInterval(triggerNote, 520);

    const eng: AudioEngineRefs = {
      ctx,
      analyser,
      noiseGain,
      noiseFilter,
      humGain,
      musicGain,
      reverbGain,
      eqBands,
      pannerL,
      pannerR,
      noteTimer,
      noiseSource,
      oscHum1,
      oscHum2,
      trackRef,
    };

    engineRef.current = eng;
    applyAcousticParameters(eng, scene, effectiveAnc, spatialWidth, eqGains);
    setIsPlaying(true);
  }, [applyAcousticParameters, effectiveAnc, eqGains, scene, spatialWidth]);

  useEffect(() => {
    if (engineRef.current) {
      applyAcousticParameters(engineRef.current, scene, effectiveAnc, spatialWidth, eqGains);
    }
  }, [scene, effectiveAnc, spatialWidth, eqGains, applyAcousticParameters]);

  useEffect(() => () => stopAudio(), [stopAudio]);

  // Dual-Layer 60fps FFT + Stereo Phase Lissajous Scope
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!scopeVisible || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let phase = 0;
    const stopObserving = observeCanvasSize(canvas);
    const analyser = engineRef.current?.analyser;
    const freqData = new Uint8Array(analyser?.frequencyBinCount ?? 0);
    const timeData = new Uint8Array(analyser?.fftSize ?? 0);

    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const { width: w, height: h } = canvas;
      ctx.clearRect(0, 0, w, h);

      // Measurement reticle grid
      ctx.strokeStyle = 'rgba(245, 244, 240, 0.05)';
      ctx.lineWidth = 1 * dpr;
      for (let gx = 1; gx < 10; gx++) {
        const x = (w / 10) * gx;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let gy = 1; gy < 4; gy++) {
        const y = (h / 4) * gy;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      const spectrumW = w * 0.72;
      const barCount = 44;
      const gap = 3.5 * dpr;
      const barWidth = (spectrumW - gap * (barCount - 1)) / barCount;

      const scopeCx = w * 0.86;
      const scopeCy = h * 0.52;
      const scopeR = Math.min(w * 0.11, h * 0.36);

      // Phase scope circle reticle
      ctx.strokeStyle = 'rgba(245, 244, 240, 0.12)';
      ctx.beginPath();
      ctx.arc(scopeCx, scopeCy, scopeR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(scopeCx, scopeCy, scopeR * 0.5, 0, Math.PI * 2);
      ctx.stroke();

      if (analyser && isPlaying) {
        analyser.getByteFrequencyData(freqData);
        analyser.getByteTimeDomainData(timeData);

        for (let i = 0; i < barCount; i++) {
          const bin = Math.floor((i / barCount) * (freqData.length * 0.72));
          const val = freqData[bin] / 255;
          const barH = Math.max(3 * dpr, val * h * 0.78);
          const x = i * (barWidth + gap);
          ctx.fillStyle =
            i < 10
              ? `rgba(224, 79, 46, ${0.42 + val * 0.58})`
              : `rgba(245, 244, 240, ${0.18 + val * 0.65})`;
          ctx.fillRect(x, h - barH, barWidth, barH);
        }

        // Waveform overlay
        ctx.beginPath();
        ctx.strokeStyle = '#E04F2E';
        ctx.lineWidth = 1.6 * dpr;
        for (let i = 0; i < timeData.length; i++) {
          const x = (i / (timeData.length - 1)) * spectrumW;
          const v = (timeData[i] - 128) / 128;
          const y = h * 0.42 + v * h * 0.32;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Lissajous stereo phase trace
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(224, 79, 46, 0.9)';
        ctx.lineWidth = 1.4 * dpr;
        for (let i = 0; i < timeData.length - 16; i += 2) {
          const l = (timeData[i] - 128) / 128;
          const r = (timeData[i + 12] - 128) / 128;
          const px = scopeCx + l * scopeR * 1.35;
          const py = scopeCy + r * scopeR * 1.35;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      } else {
        phase += 0.032;
        const ancFactor = 1 - effectiveAnc / 100;
        for (let i = 0; i < barCount; i++) {
          const norm = i / barCount;
          const lowRumble = Math.exp(-norm * 4.2) * ancFactor * 0.58;
          const musicPeak = Math.exp(-Math.pow((norm - 0.36) * 5, 2)) * 0.34;
          const ripple = (Math.sin(phase + i * 0.35) * 0.5 + 0.5) * (0.08 + lowRumble * 0.28);
          const barH = Math.max(3 * dpr, (lowRumble + musicPeak + ripple) * h * 0.72);
          const x = i * (barWidth + gap);
          ctx.fillStyle =
            i < 10 ? 'rgba(224, 79, 46, 0.38)' : 'rgba(245, 244, 240, 0.16)';
          ctx.fillRect(x, h - barH, barWidth, barH);
        }

        // Standby Lissajous preview
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(224, 79, 46, 0.65)';
        ctx.lineWidth = 1.3 * dpr;
        const spread = 0.35 + (spatialWidth / 100) * 0.6;
        for (let a = 0; a <= 80; a++) {
          const u = (a / 80) * Math.PI * 2;
          const px = scopeCx + Math.sin(u * 2 + phase) * scopeR * spread;
          const py = scopeCy + Math.cos(u * 3 - phase * 0.7) * scopeR * 0.75;
          if (a === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      rafRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => {
      cancelAnimationFrame(rafRef.current);
      stopObserving();
    };
  }, [scopeVisible, isPlaying, effectiveAnc, spatialWidth]);

  const effectiveNoiseDb =
    scene === 'anechoic' ? 18 : Math.round(80 - (effectiveAnc / 100) * 48);
  const clarityPct = Math.round(60 + (effectiveAnc / 100) * 39);

  const sceneOptions: Array<{ key: SceneKey; icon: typeof Plane; zh: string; en: string; db: string }> = [
    { key: 'cabin', icon: Plane, zh: '万米客舱', en: 'Cabin 35k ft', db: '82 dB' },
    { key: 'rain', icon: CloudRain, zh: '东京雨夜咖啡馆', en: 'Rainy Café', db: '68 dB' },
    { key: 'metro', icon: TrainFront, zh: '地铁轨噪', en: 'Metro Rail', db: '86 dB' },
    { key: 'hall', icon: Music, zh: '交响音乐厅', en: 'Symphony Hall', db: '54 dB' },
    { key: 'anechoic', icon: ShieldCheck, zh: '消声实验室', en: 'Anechoic', db: '18 dB' },
  ];

  const handleSelectSignature = (sig: SignatureKey) => {
    setSignature(sig);
    setEqGains([...SIGNATURES[sig].bands] as [number, number, number, number, number]);
  };

  return (
    <section
      id="acoustic-lab"
      className="aura-grid-dark relative overflow-hidden bg-[#0D0E10] py-24 text-[#F5F4F0] sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 font-mono-tech text-xs uppercase tracking-[0.22em] text-[#E04F2E]">
              <Radio className="h-3.5 w-3.5" />
              <span>{t('lab.tag')}</span>
            </span>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-5xl">
              {t('lab.title')}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#F5F4F0]/65 sm:text-base">
              {t('lab.subtitle')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Instant A/B Bypass Switch */}
            <button
              type="button"
              onClick={() => setAbBypass((v) => !v)}
              className={`inline-flex items-center gap-2 rounded-full border px-5 py-3.5 font-mono-tech text-xs font-semibold transition-all ${
                abBypass
                  ? 'border-amber-400/70 bg-amber-400/15 text-amber-300'
                  : 'border-white/20 bg-white/[0.04] text-[#F5F4F0]/85 hover:border-white/45'
              }`}
            >
              <span>{abBypass ? (isZh ? 'A/B：原始环境噪' : 'A/B: RAW NOISE') : isZh ? 'A/B：AURA 降噪中' : 'A/B: ANC ACTIVE'}</span>
            </button>

            <button
              type="button"
              onClick={isPlaying ? stopAudio : startAudio}
              className={`inline-flex items-center gap-2.5 rounded-full px-6 py-3.5 text-sm font-semibold transition-all duration-300 ${
                isPlaying
                  ? 'border border-white/25 bg-white/10 text-white hover:bg-white/15'
                  : 'bg-[#E04F2E] text-white shadow-[0_0_36px_rgba(224,79,46,0.4)] hover:bg-[#c94122]'
              }`}
            >
              {isPlaying ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              <span>{isPlaying ? t('lab.stopAudio') : t('lab.startAudio')}</span>
            </button>
          </div>
        </div>

        {/* DSP Studio Rack */}
        <div className="mt-12 grid gap-6 lg:grid-cols-12">
          {/* Left: Monitor + Scenes + Track Selector */}
          <div className="rounded-[32px] border border-white/10 bg-[#14161B] p-6 shadow-2xl lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div className="flex items-center gap-2.5">
                <Headphones className="h-4 w-4 text-[#E04F2E]" />
                <span className="font-mono-tech text-[11px] tracking-[0.14em] text-[#F5F4F0]/80">
                  FFT SPECTRUM + STEREO PHASE LISSAJOUS
                </span>
              </div>
              <div className="flex items-center gap-5 font-mono-tech text-xs">
                <div>
                  <span className="text-[#8E9299]">{t('lab.noiseFloor')}: </span>
                  <span className={abBypass ? 'text-amber-300' : 'text-white'}>
                    {effectiveNoiseDb} dB
                  </span>
                </div>
                <div>
                  <span className="text-[#8E9299]">{t('lab.signalClarity')}: </span>
                  <span className="text-[#E04F2E]">{clarityPct}%</span>
                </div>
              </div>
            </div>

            <div
              className={`relative mt-5 h-60 w-full overflow-hidden rounded-2xl border bg-[#0A0B0D] p-3 transition-colors duration-300 sm:h-68 ${
                abBypass
                  ? 'border-amber-400/60 shadow-[0_0_24px_rgba(251,191,36,0.14)]'
                  : 'border-white/8'
              }`}
            >
              <canvas ref={canvasRef} className="h-full w-full" />
              <div className="pointer-events-none absolute left-4 top-3 flex items-center gap-2 font-mono-tech text-[10px] uppercase tracking-[0.18em]">
                <span className={isPlaying ? 'text-[#E04F2E]' : 'text-[#8E9299]'}>
                  {isPlaying ? '● LIVE 48KHZ DSP' : '○ STANDBY PREVIEW'}
                </span>
                {abBypass && (
                  <span className="rounded bg-amber-400/20 px-2 py-0.5 text-amber-300">
                    {isZh ? '原始噪音直通' : 'RAW BYPASS'}
                  </span>
                )}
              </div>
              <div
                className={`pointer-events-none absolute right-4 top-3 font-mono-tech text-xs font-semibold ${
                  abBypass ? 'text-amber-300' : 'text-[#E04F2E]'
                }`}
              >
                -{Math.round((effectiveAnc / 100) * 48)} dB ANC
              </div>
            </div>

            {/* 5 Ambient Scenes */}
            <div className="mt-6">
              <div className="mb-2.5 font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#8E9299]">
                {t('lab.sceneLabel')} (5)
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                {sceneOptions.map((item) => {
                  const Icon = item.icon;
                  const active = scene === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setScene(item.key)}
                      className={`rounded-2xl border p-3 text-left transition-all ${
                        active
                          ? 'border-[#E04F2E] bg-[#E04F2E]/14 text-white'
                          : 'border-white/10 bg-white/[0.02] text-[#F5F4F0]/65 hover:border-white/25'
                      }`}
                    >
                      <Icon className={`h-4 w-4 ${active ? 'text-[#E04F2E]' : 'text-[#8E9299]'}`} />
                      <div className="mt-2 truncate text-xs font-medium">
                        {isZh ? item.zh : item.en}
                      </div>
                      <div className="mt-0.5 font-mono-tech text-[10px] text-[#8E9299]">
                        {item.db}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3 Reference Synth Tracks */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
              <span className="inline-flex items-center gap-2 font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#8E9299]">
                <Disc3 className="h-3.5 w-3.5 text-[#E04F2E]" />
                <span>{isZh ? '参考试听音源' : 'REFERENCE SYNTH STREAM'}</span>
              </span>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { key: 'piano', zh: '北欧钢琴分解', en: 'Nordic Piano' },
                    { key: 'bass', zh: '模拟深沉低音', en: 'Analog Sub' },
                    { key: 'harp', zh: '高频泛音竖琴', en: 'Harmonic Harp' },
                  ] as const
                ).map((tr) => (
                  <button
                    key={tr.key}
                    type="button"
                    onClick={() => setTrack(tr.key)}
                    className={`rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
                      track === tr.key
                        ? 'bg-[#F5F4F0] text-[#0D0E10]'
                        : 'border border-white/15 text-[#F5F4F0]/70 hover:border-white/35'
                    }`}
                  >
                    {isZh ? tr.zh : tr.en}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Faders + Sound Signatures + 5-Band EQ */}
          <div className="flex flex-col justify-between rounded-[32px] border border-white/10 bg-[#14161B] p-6 shadow-2xl lg:col-span-5">
            <div className="space-y-6">
              {/* Primary ANC Depth */}
              <div>
                <div className="flex items-baseline justify-between">
                  <label className="text-sm font-semibold text-[#F5F4F0]">{t('lab.ancDepth')}</label>
                  <span className="font-mono-tech text-xl font-bold text-[#E04F2E]">
                    {effectiveAnc}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={effectiveAnc}
                  onChange={(e) => {
                    setAbBypass(false);
                    setAncDepth(Number(e.target.value));
                  }}
                  className={`aura-slider mt-3 w-full transition-opacity ${abBypass ? 'opacity-50' : ''}`}
                />
                <div className="mt-1.5 flex justify-between font-mono-tech text-[10px] uppercase tracking-wider text-[#8E9299]">
                  <span>{t('lab.ancOff')}</span>
                  <span>{t('lab.ancMax')}</span>
                </div>
              </div>

              {/* Spatial Width */}
              <div>
                <div className="flex items-baseline justify-between">
                  <label className="text-xs font-medium text-[#F5F4F0]/85">
                    {t('lab.spatialStage')}
                  </label>
                  <span className="font-mono-tech text-xs text-[#F5F4F0]/80">{spatialWidth}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={spatialWidth}
                  onChange={(e) => setSpatialWidth(Number(e.target.value))}
                  className="aura-slider mt-2.5 w-full"
                />
              </div>

              <div className="h-px bg-white/10" />

              {/* 4 Sound Signatures */}
              <div>
                <div className="mb-2.5 font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#8E9299]">
                  {isZh ? '声学调音风格预设' : 'ACOUSTIC TUNING SIGNATURES'}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(Object.keys(SIGNATURES) as SignatureKey[]).map((sig) => (
                    <button
                      key={sig}
                      type="button"
                      onClick={() => handleSelectSignature(sig)}
                      className={`rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors ${
                        signature === sig
                          ? 'border-[#E04F2E] bg-[#E04F2E]/15 text-white'
                          : 'border-white/10 bg-white/[0.02] text-[#F5F4F0]/70 hover:border-white/25'
                      }`}
                    >
                      {isZh ? SIGNATURES[sig].zh : SIGNATURES[sig].en}
                    </button>
                  ))}
                </div>
              </div>

              {/* 5-Band Parametric EQ */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#8E9299]">
                    {isZh ? '5 段参量均衡器 (EQ)' : '5-BAND PARAMETRIC EQ'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSignature('studio');
                      setEqGains([0, 0, 0, 0, 0]);
                    }}
                    className="font-mono-tech text-[10px] text-[#8E9299] underline underline-offset-2 transition-colors hover:text-[#E04F2E]"
                  >
                    {isZh ? '归零重置' : 'Reset Flat'}
                  </button>
                </div>
                {BAND_LABELS.map((label, idx) => (
                  <div key={label} className="grid grid-cols-12 items-center gap-3">
                    <span className="col-span-2 font-mono-tech text-[11px] text-[#8E9299]">
                      {label}
                    </span>
                    <input
                      type="range"
                      min={-12}
                      max={12}
                      step={1}
                      value={eqGains[idx]}
                      onChange={(e) => {
                        const next = [...eqGains] as [number, number, number, number, number];
                        next[idx] = Number(e.target.value);
                        setEqGains(next);
                      }}
                      className="aura-slider col-span-8 w-full"
                    />
                    <span className="col-span-2 text-right font-mono-tech text-[11px] text-[#F5F4F0]/80">
                      {eqGains[idx] > 0 ? `+${eqGains[idx]}` : eqGains[idx]}dB
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
