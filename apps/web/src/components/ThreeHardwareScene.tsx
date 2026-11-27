import { ContactShadows, Environment, Html, Lightformer, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useInView } from 'framer-motion';
import { Component, type ReactNode, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { EngravingFont } from '../types/api';

export type CameraPresetKey = 'front' | 'angle' | 'detail' | 'engraving';
export type StudioLightingPreset = 'gallery' | 'noir' | 'daylight' | 'copper';

export interface HardwareSceneProps {
  productSlug: string;
  finishHex: string;
  finishMetalness?: number;
  finishRoughness?: number;
  cushionHex: string;
  cushionMetalness?: number;
  cushionRoughness?: number;
  cushionCode?: string;
  accessoryCodes?: string[];
  engravingText?: string;
  engravingFont?: EngravingFont;
  cameraPreset?: CameraPresetKey;
  cameraTrigger?: number;
  lightingPreset?: StudioLightingPreset;
  exploded?: number; // 0..1
  autoRotate?: boolean;
  showHotspots?: boolean;
  compact?: boolean;
  darkStage?: boolean;
  onRegisterCapture?: (fn: () => string | null) => void;
}

class WebGLErrorBoundary extends Component<
  { children: ReactNode; fallbackHex: string },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode; fallbackHex: string }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center rounded-3xl border border-white/10 bg-[#17191D] p-8 text-center text-[#F5F4F0]">
          <div
            className="h-24 w-24 rounded-full border border-white/20 shadow-inner"
            style={{ backgroundColor: this.props.fallbackHex }}
          />
          <p className="mt-4 font-mono-tech text-xs uppercase tracking-widest text-[#8E9299]">
            AURA 3D PBR Preview
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

// 1. Procedural Brushed Anodized Aluminum Micro-Bump Texture
function useBrushedMetalBump() {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, 512, 512);
      for (let y = 0; y < 512; y++) {
        const shade = 118 + Math.floor(Math.random() * 20);
        ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
        ctx.fillRect(0, y, 512, 1);
      }
      // Subtle radial brushed lines
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      for (let r = 8; r < 256; r += 3) {
        ctx.beginPath();
        ctx.arc(256, 256, r, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    return tex;
  }, []);
}

// 2. Procedural Perforated Micro-Mesh Acoustic Disc Texture
function useAcousticMeshTexture() {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(256, 256, 20, 256, 256, 250);
      grad.addColorStop(0, '#363940');
      grad.addColorStop(0.65, '#25272D');
      grad.addColorStop(1, '#1A1C20');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 512);

      // Concentric Fibonacci / radial acoustic micro-perforations
      for (let ring = 1; ring <= 14; ring++) {
        const radius = ring * 15.5;
        const count = Math.max(8, Math.round((2 * Math.PI * radius) / 14));
        for (let i = 0; i < count; i++) {
          const angle = (i / count) * Math.PI * 2 + ring * 0.15;
          const x = 256 + Math.cos(angle) * radius;
          const y = 256 + Math.sin(angle) * radius;
          ctx.fillStyle = '#090A0C';
          ctx.beginPath();
          ctx.arc(x, y, 2.7, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.14)';
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }, []);
}

// 3. Procedural Leather / Kvadrat Textile Micro-Bump Texture
function useTactileCushionBump(isWeave: boolean) {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, 256, 256);
      if (isWeave) {
        for (let y = 0; y < 256; y += 4) {
          for (let x = 0; x < 256; x += 4) {
            const alt = ((x + y) / 4) % 2 === 0;
            ctx.fillStyle = alt ? '#A8A8A8' : '#585858';
            ctx.fillRect(x, y, 3, 2);
          }
        }
      } else {
        // Fine aniline lambskin pebbles
        for (let i = 0; i < 4200; i++) {
          const x = Math.random() * 256;
          const y = Math.random() * 256;
          const r = 0.8 + Math.random() * 1.8;
          const v = 105 + Math.floor(Math.random() * 48);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(isWeave ? 8 : 5, isWeave ? 8 : 5);
    return tex;
  }, [isWeave]);
}

// 4. Procedural Laser-Engraved Nameplate with 3 Typography Styles
function useEngravingTexture(
  text: string,
  finishHex: string,
  font: EngravingFont,
  subtitle = 'AURA BESPOKE · 40MM BE'
) {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 224;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = finishHex;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Subtle machined horizontal hairline brushing
      for (let y = 0; y < canvas.height; y += 2) {
        ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)';
        ctx.fillRect(0, y, canvas.width, 1);
      }

      const c = new THREE.Color(finishHex);
      const luminance = 0.299 * c.r + 0.587 * c.g + 0.114 * c.b;
      const isLightOrMid = luminance > 0.22;
      const etchColor = isLightOrMid ? '#111214' : '#F5F4F0';
      const subColor = isLightOrMid ? 'rgba(17, 18, 20, 0.65)' : 'rgba(245, 244, 240, 0.68)';
      const borderColor = isLightOrMid ? 'rgba(17, 18, 20, 0.35)' : 'rgba(245, 244, 240, 0.35)';

      // Machined inset border
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 4;
      ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);

      // Precision orange dot + AURA signature header
      ctx.fillStyle = '#E04F2E';
      ctx.beginPath();
      ctx.arc(54, 52, 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = subColor;
      ctx.font = '600 20px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(subtitle, 76, 53);

      // Main laser-etched custom text
      const display = text.trim().toUpperCase() || 'AURA EDITION';
      const size = display.length > 13 ? 44 : display.length > 9 ? 54 : 62;
      ctx.fillStyle = etchColor;
      if (font === 'serif') {
        ctx.font = `italic 600 ${size}px Georgia, "Times New Roman", serif`;
      } else if (font === 'sans') {
        ctx.font = `800 ${size}px "Syne", "Inter", sans-serif`;
      } else {
        ctx.font = `600 ${size}px "JetBrains Mono", monospace`;
      }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(display, canvas.width / 2, 140);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    texture.needsUpdate = true;
    return texture;
  }, [text, finishHex, font, subtitle]);
}

function AuraOneHeadphones({
  finishHex,
  finishMetalness = 0.86,
  finishRoughness = 0.22,
  cushionHex,
  cushionMetalness = 0.05,
  cushionRoughness = 0.76,
  cushionCode = '',
  accessoryCodes = [],
  engravingText = '',
  engravingFont = 'mono',
  exploded = 0,
  showHotspots = false,
  compact = false,
}: Omit<HardwareSceneProps, 'productSlug' | 'cameraPreset' | 'darkStage' | 'lightingPreset' | 'autoRotate' | 'onRegisterCapture'>) {
  const groupRef = useRef<THREE.Group>(null);
  const ledMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const brushedBump = useBrushedMetalBump();
  const acousticMeshTex = useAcousticMeshTexture();
  const cushionBump = useTactileCushionBump(cushionCode.includes('kvadrat'));
  const engravingTexture = useEngravingTexture(engravingText, finishHex, engravingFont);

  useEffect(() => {
    return () => {
      brushedBump.dispose();
      acousticMeshTex.dispose();
      cushionBump.dispose();
      engravingTexture.dispose();
    };
  }, [brushedBump, acousticMeshTex, cushionBump, engravingTexture]);

  // Sculpted Bang & Olufsen-inspired curved LatheGeometry earcup shell
  const sculptedCupGeom = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.01, 0.22),
      new THREE.Vector2(0.46, 0.215),
      new THREE.Vector2(0.55, 0.185),
      new THREE.Vector2(0.61, 0.11),
      new THREE.Vector2(0.64, -0.02),
      new THREE.Vector2(0.625, -0.15),
      new THREE.Vector2(0.56, -0.19),
      new THREE.Vector2(0.49, -0.17),
    ];
    return new THREE.LatheGeometry(pts, 64);
  }, []);

  // Architectural tapered spring-steel + stitched leather headband
  const headbandGeom = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.12, 0.18, 0),
      new THREE.Vector3(-1.05, 1.02, 0),
      new THREE.Vector3(-0.56, 1.58, 0),
      new THREE.Vector3(0, 1.72, 0),
      new THREE.Vector3(0.56, 1.58, 0),
      new THREE.Vector3(1.05, 1.02, 0),
      new THREE.Vector3(1.12, 0.18, 0),
    ]);
    return new THREE.TubeGeometry(curve, 72, 0.092, 28, false);
  }, []);

  const innerPadGeom = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.74, 1.32, 0),
      new THREE.Vector3(-0.38, 1.56, 0),
      new THREE.Vector3(0, 1.63, 0),
      new THREE.Vector3(0.38, 1.56, 0),
      new THREE.Vector3(0.74, 1.32, 0),
    ]);
    return new THREE.TubeGeometry(curve, 48, 0.088, 24, false);
  }, []);

  // Knurled rotary crown teeth
  const knurlAngles = useMemo(
    () => Array.from({ length: 18 }, (_, i) => (i / 18) * Math.PI * 2),
    []
  );

  // Smooth exploded value interpolation
  const smoothExploded = useRef(exploded);
  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    smoothExploded.current = THREE.MathUtils.lerp(
      smoothExploded.current,
      exploded,
      Math.min(1, delta * 6)
    );
    if (groupRef.current) {
      groupRef.current.position.y = Math.sin(t * 1.05) * (compact ? 0.045 : 0.025) - 0.12;
      if (compact) {
        groupRef.current.rotation.y = Math.sin(t * 0.45) * 0.48 + 0.34;
      }
    }
    if (ledMatRef.current) {
      ledMatRef.current.emissiveIntensity = 1.9 + Math.sin(t * 2.8) * 0.6;
    }
  });

  const exp = exploded; // reactive for smooth placement + hotspots
  const hasStand = accessoryCodes.includes('magnetic-stand');
  const hasCable = accessoryCodes.includes('balanced-cable');
  const hasDac = accessoryCodes.includes('dac-dongle');

  const renderEarCup = (side: -1 | 1) => {
    const xPos = side * 0.98;
    const tilt = side * -0.12;
    const explodeDir = side;

    return (
      <group key={side} position={[xPos, -0.26, 0]} rotation={[0, 0, tilt]}>
        {/* Polished Titanium Telescopic Slider Rod */}
        <mesh position={[side * 0.13, 0.56, 0]} castShadow>
          <cylinderGeometry args={[0.046, 0.046, 0.54, 28]} />
          <meshStandardMaterial color="#D8DDE6" metalness={0.96} roughness={0.14} />
        </mesh>

        {/* Chamfered Slider Collar */}
        <mesh position={[side * 0.13, 0.78, 0]} castShadow>
          <cylinderGeometry args={[0.085, 0.075, 0.12, 28]} />
          <meshStandardMaterial
            color={finishHex}
            metalness={finishMetalness}
            roughness={finishRoughness}
            bumpMap={brushedBump}
            bumpScale={0.004}
          />
        </mesh>

        {/* Sculpted Gimbal Yoke Arm */}
        <mesh position={[side * 0.13, 0.24, 0]} rotation={[0, 0, side * 0.16]} castShadow>
          <boxGeometry args={[0.068, 0.4, 0.13]} />
          <meshStandardMaterial
            color={finishHex}
            metalness={finishMetalness}
            roughness={finishRoughness}
          />
        </mesh>

        {/* LAYER 1 (Outer): Sculpted Lathe CNC Anodized Aluminum Shell (unified concentric oval group) */}
        <group position={[explodeDir * exp * 0.88, 0, 0]}>
          <group scale={[1, 1.08, 0.92]}>
            <mesh
              geometry={sculptedCupGeom}
              rotation={[0, 0, side === 1 ? -Math.PI / 2 : Math.PI / 2]}
              castShadow
              receiveShadow
            >
              <meshPhysicalMaterial
                color={finishHex}
                metalness={finishMetalness}
                roughness={finishRoughness}
                clearcoat={0.28}
                clearcoatRoughness={0.2}
                bumpMap={brushedBump}
                bumpScale={0.004}
              />
            </mesh>

            {/* Concentric Diamond-Cut Specular Chamfer Ring */}
            <mesh position={[side * 0.212, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.475, 0.02, 24, 72]} />
              <meshStandardMaterial color="#F2F4F8" metalness={0.98} roughness={0.1} />
            </mesh>

            {/* Concentric Perforated Micro-Mesh Acoustic Disc */}
            <mesh position={[side * 0.218, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.458, 0.458, 0.016, 64]} />
              <meshStandardMaterial map={acousticMeshTex} metalness={0.72} roughness={0.36} />
            </mesh>
          </group>

          {/* Inlaid CNC Brushed Metal Engraving Medallion on Right Earcup (un-squashed crisp aspect) */}
          {side === 1 && (
            <group position={[0.236, 0, 0]}>
              {/* Chamfered titanium medallion frame */}
              <mesh castShadow>
                <boxGeometry args={[0.016, 0.195, 0.6]} />
                <meshStandardMaterial color="#E5E9F0" metalness={0.95} roughness={0.16} />
              </mesh>
              {/* Engraved brushed face */}
              <mesh position={[0.01, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
                <planeGeometry args={[0.57, 0.172]} />
                <meshStandardMaterial
                  map={engravingTexture}
                  metalness={0.48}
                  roughness={0.34}
                />
              </mesh>
            </group>
          )}

          {/* Machined Knurled Tactile Crown Dial + Glowing Acoustic LED */}
          {side === 1 && (
            <>
              <group position={[0.04, 0.48, -0.34]} rotation={[0.42, 0, 0]}>
                <mesh>
                  <cylinderGeometry args={[0.072, 0.072, 0.095, 28]} />
                  <meshStandardMaterial color="#DFE3EA" metalness={0.96} roughness={0.14} />
                </mesh>
                {knurlAngles.map((a, idx) => (
                  <mesh key={idx} position={[Math.cos(a) * 0.072, 0, Math.sin(a) * 0.072]}>
                    <boxGeometry args={[0.008, 0.085, 0.008]} />
                    <meshStandardMaterial color="#9EA3AC" metalness={0.95} roughness={0.22} />
                  </mesh>
                ))}
              </group>
              {/* Recessed LED bezel + glowing acoustic orange indicator */}
              <group position={[0.14, -0.44, 0.25]}>
                <mesh rotation={[0, Math.PI / 2, 0]}>
                  <torusGeometry args={[0.028, 0.008, 12, 24]} />
                  <meshStandardMaterial color="#D8DCE4" metalness={0.95} roughness={0.18} />
                </mesh>
                <mesh>
                  <sphereGeometry args={[0.022, 16, 16]} />
                  <meshStandardMaterial
                    ref={ledMatRef}
                    color="#E04F2E"
                    emissive="#E04F2E"
                    emissiveIntensity={2.1}
                    toneMapped={false}
                  />
                </mesh>
              </group>
            </>
          )}

          {side === 1 && (showHotspots || exp > 0.25) && (
            <Html position={[0.08, 0.62, 0.12]} center distanceFactor={6}>
              <div className="pointer-events-none whitespace-nowrap rounded-full border border-white/25 bg-[#111214]/90 px-2.5 py-1 font-mono-tech text-[10px] text-[#F5F4F0] shadow-lg backdrop-blur-md">
                <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-[#E04F2E]" />
                6061-T6 CNC SHELL
              </div>
            </Html>
          )}
        </group>

        {/* LAYER 2 (Internal Engine): 40mm Pure Beryllium Driver + Copper Voice Coil + Neodymium Ring
            Strictly nested inside the acoustic chamber (x = -0.06..+0.08) so ZERO clipping occurs when assembled! */}
        <group position={[explodeDir * exp * 0.26, 0, 0]} visible={exp > 0.015}>
          {/* Neodymium Magnetic Stator Ring */}
          <mesh position={[-side * 0.04, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.35, 0.048, 20, 48]} />
            <meshStandardMaterial color="#3A3E47" metalness={0.9} roughness={0.25} />
          </mesh>
          {/* Precision Wound OFC Copper Voice Coil */}
          <mesh position={[-side * 0.04, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.24, 0.24, 0.11, 36, 1, true]} />
            <meshStandardMaterial
              color="#D47442"
              metalness={0.92}
              roughness={0.2}
              side={THREE.DoubleSide}
            />
          </mesh>
          {/* 40mm Pure Beryllium Shallow Acoustic Dome */}
          <mesh
            position={[-side * 0.02, 0, 0]}
            rotation={[0, 0, side === 1 ? -Math.PI / 2 : Math.PI / 2]}
            scale={[1, 0.42, 1]}
          >
            <sphereGeometry args={[0.25, 36, 24, 0, Math.PI * 2, 0, Math.PI * 0.45]} />
            <meshPhysicalMaterial
              color="#E2E6EE"
              metalness={0.95}
              roughness={0.12}
              clearcoat={0.6}
            />
          </mesh>

          {side === 1 && (showHotspots || exp > 0.25) && (
            <Html position={[0.02, -0.58, 0.18]} center distanceFactor={6}>
              <div className="pointer-events-none whitespace-nowrap rounded-full border border-[#E04F2E]/60 bg-[#111214]/92 px-2.5 py-1 font-mono-tech text-[10px] text-[#E04F2E] shadow-lg backdrop-blur-md">
                40MM PURE BERYLLIUM DRIVER
              </div>
            </Html>
          )}
        </group>

        {/* LAYER 3 (Inner): Acoustic Baffle & Magnetic Memory Aniline Lambskin Cushion */}
        <group position={[-explodeDir * exp * 0.36, 0, 0]}>
          <group scale={[1, 1.08, 0.92]}>
            <mesh position={[-side * 0.16, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.53, 0.53, 0.036, 48]} />
              <meshStandardMaterial color="#1A1C21" metalness={0.25} roughness={0.85} />
            </mesh>

            <mesh position={[-side * 0.23, 0, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
              <torusGeometry args={[0.455, 0.175, 28, 64]} />
              <meshStandardMaterial
                color={cushionHex}
                metalness={cushionMetalness}
                roughness={cushionRoughness}
                bumpMap={cushionBump}
                bumpScale={0.012}
              />
            </mesh>
          </group>

          {side === -1 && (showHotspots || exp > 0.25) && (
            <Html position={[0.22, -0.58, 0]} center distanceFactor={6}>
              <div className="pointer-events-none whitespace-nowrap rounded-full border border-white/25 bg-[#111214]/90 px-2.5 py-1 font-mono-tech text-[10px] text-[#F5F4F0] shadow-lg backdrop-blur-md">
                MAGNETIC ACOUSTIC SEAL
              </div>
            </Html>
          )}
        </group>
      </group>
    );
  };

  return (
    <group ref={groupRef}>
      {/* Main Architectural Headband */}
      <mesh geometry={headbandGeom} castShadow receiveShadow>
        <meshPhysicalMaterial
          color={finishHex}
          metalness={finishMetalness}
          roughness={finishRoughness}
          clearcoat={0.2}
          bumpMap={brushedBump}
          bumpScale={0.004}
        />
      </mesh>

      {/* Stitched Lambskin Inner Bridge */}
      <mesh geometry={innerPadGeom} castShadow>
        <meshStandardMaterial
          color={cushionHex}
          metalness={cushionMetalness}
          roughness={cushionRoughness}
          bumpMap={cushionBump}
          bumpScale={0.01}
        />
      </mesh>

      {renderEarCup(-1)}
      {renderEarCup(1)}

      {/* Optional Magnetic Anodized Aluminum Stand */}
      {hasStand && (
        <group position={[0, -1.36, -0.05]}>
          <mesh receiveShadow castShadow>
            <cylinderGeometry args={[0.72, 0.8, 0.085, 56]} />
            <meshPhysicalMaterial
              color="#C8CCD4"
              metalness={0.92}
              roughness={0.18}
              clearcoat={0.3}
            />
          </mesh>
          <mesh position={[0, 1.44, -0.14]} castShadow>
            <cylinderGeometry args={[0.042, 0.058, 2.82, 28]} />
            <meshStandardMaterial color="#B6BBC4" metalness={0.94} roughness={0.16} />
          </mesh>
        </group>
      )}

      {/* Optional 4.4mm Balanced OCC Cable */}
      {hasCable && (
        <group position={[-0.95, -0.94, 0.14]} rotation={[0, 0, 0.12]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.045, 0.038, 0.24, 24]} />
            <meshStandardMaterial color="#DFB85A" metalness={0.96} roughness={0.15} />
          </mesh>
          <mesh position={[0, -0.26, 0]}>
            <cylinderGeometry args={[0.022, 0.022, 0.36, 16]} />
            <meshStandardMaterial color="#25272C" metalness={0.3} roughness={0.68} />
          </mesh>
        </group>
      )}

      {/* Optional 32bit USB-C Reference DAC Dongle */}
      {hasDac && (
        <group position={[1.45, -1.24, 0.45]} rotation={[0, -0.45, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.42, 0.11, 0.22]} />
            <meshStandardMaterial color="#2A2D34" metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh position={[0.14, 0.06, 0]}>
            <sphereGeometry args={[0.018, 12, 12]} />
            <meshStandardMaterial color="#E04F2E" emissive="#E04F2E" emissiveIntensity={2.2} />
          </mesh>
        </group>
      )}
    </group>
  );
}

function AuraMonolithSpeaker({
  finishHex,
  finishMetalness = 0.86,
  finishRoughness = 0.22,
  cushionHex,
  cushionMetalness = 0.05,
  cushionRoughness = 0.86,
  cushionCode = '',
  accessoryCodes = [],
  engravingText = '',
  engravingFont = 'mono',
  exploded = 0,
  showHotspots = false,
  compact = false,
}: Omit<HardwareSceneProps, 'productSlug' | 'cameraPreset' | 'darkStage' | 'lightingPreset' | 'autoRotate' | 'onRegisterCapture'>) {
  const groupRef = useRef<THREE.Group>(null);
  const ledMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const brushedBump = useBrushedMetalBump();
  const grilleBump = useTactileCushionBump(true);
  const engravingTexture = useEngravingTexture(
    engravingText,
    finishHex,
    engravingFont,
    'AURA MONOLITH · 360° ARRAY'
  );

  useEffect(() => {
    return () => {
      brushedBump.dispose();
      grilleBump.dispose();
      engravingTexture.dispose();
    };
  }, [brushedBump, grilleBump, engravingTexture]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (groupRef.current) {
      groupRef.current.position.y = Math.sin(t * 0.9) * (compact ? 0.04 : 0.02) - 0.12;
      if (compact) {
        groupRef.current.rotation.y = t * 0.25;
      }
    }
    if (ledMatRef.current) {
      ledMatRef.current.emissiveIntensity = 1.9 + Math.sin(t * 2.4) * 0.55;
    }
  });

  const exp = exploded;
  const isWalnut = cushionCode.includes('walnut');
  const hasPlinth = accessoryCodes.includes('isolation-plinth');
  const hasDial = accessoryCodes.includes('remote-puck');

  const ribAngles = useMemo(() => {
    const count = isWalnut ? 36 : 52;
    return Array.from({ length: count }, (_, i) => (i / count) * Math.PI * 2);
  }, [isWalnut]);

  return (
    <group ref={groupRef}>
      {/* Upper CNC Anodized Acoustic Lens Dome (lifts cleanly on explode) */}
      <group position={[0, 1.12 + exp * 0.32, 0]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.88, 0.98, 0.22, 64]} />
          <meshPhysicalMaterial
            color={finishHex}
            metalness={finishMetalness}
            roughness={finishRoughness}
            clearcoat={0.28}
            bumpMap={brushedBump}
            bumpScale={0.004}
          />
        </mesh>
        <mesh position={[0, 0.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.56, 0.018, 16, 64]} />
          <meshStandardMaterial color="#F2F4F8" metalness={0.96} roughness={0.12} />
        </mesh>
        {(showHotspots || exp > 0.25) && (
          <Html position={[0.78, -0.02, 0.25]} center distanceFactor={6.2}>
            <div className="pointer-events-none whitespace-nowrap rounded-full border border-white/25 bg-[#111214]/90 px-2.5 py-1 font-mono-tech text-[10px] text-[#F5F4F0] shadow-lg backdrop-blur-md">
              360° ACOUSTIC LENS
            </div>
          </Html>
        )}
      </group>

      {/* Floating 360-degree Waveguide & Illuminated Capacitive Ring */}
      <group position={[0, 0.94 + exp * 0.24, 0]}>
        <mesh>
          <cylinderGeometry args={[0.42, 0.6, 0.24, 48]} />
          <meshStandardMaterial color="#1B1E24" metalness={0.86} roughness={0.22} />
        </mesh>
        <mesh position={[0, 0.06, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.58, 0.017, 16, 64]} />
          <meshStandardMaterial
            ref={ledMatRef}
            color="#E04F2E"
            emissive="#E04F2E"
            emissiveIntensity={2.0}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Internal 165mm Long-Throw Woofer + Copper Coil (visible when exploded!) */}
      {exp > 0.05 && (
        <group position={[0, 0.05, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.58, 0.08, 20, 48]} />
            <meshStandardMaterial color="#D47442" metalness={0.92} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.25, 0]}>
            <cylinderGeometry args={[0.52, 0.34, 0.36, 48]} />
            <meshPhysicalMaterial color="#D8DDE6" metalness={0.94} roughness={0.14} />
          </mesh>
          {(showHotspots || exp > 0.25) && (
            <Html position={[-0.68, 0.2, 0.25]} center distanceFactor={6}>
              <div className="pointer-events-none whitespace-nowrap rounded-full border border-[#E04F2E]/60 bg-[#111214]/92 px-2.5 py-1 font-mono-tech text-[10px] text-[#E04F2E] shadow-lg backdrop-blur-md">
                240W CLASS-D + 165MM WOOFER
              </div>
            </Html>
          )}
        </group>
      )}

      {/* Main Sculptural Acoustic Core + Lamella */}
      <group scale={[1 + exp * 0.16, 1, 1 + exp * 0.16]}>
        <mesh position={[0, -0.02, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.92, 0.98, 1.66, 64]} />
          <meshStandardMaterial
            color={cushionHex}
            metalness={cushionMetalness}
            roughness={cushionRoughness}
            bumpMap={grilleBump}
            bumpScale={0.015}
            transparent={exp > 0.25}
            opacity={exp > 0.25 ? Math.max(0.28, 1 - exp * 0.72) : 1}
          />
        </mesh>

        {ribAngles.map((angle, idx) => {
          const radius = 0.97 + exp * 0.26;
          return (
            <mesh
              key={idx}
              position={[Math.sin(angle) * radius, -0.02, Math.cos(angle) * radius]}
              rotation={[0, angle, 0]}
              castShadow
            >
              <boxGeometry args={[isWalnut ? 0.056 : 0.024, 1.62, isWalnut ? 0.044 : 0.022]} />
              <meshStandardMaterial
                color={isWalnut ? cushionHex : finishHex}
                metalness={isWalnut ? 0.1 : finishMetalness * 0.88}
                roughness={isWalnut ? 0.62 : finishRoughness + 0.12}
                transparent={exp > 0.35}
                opacity={exp > 0.35 ? Math.max(0.45, 1 - exp * 0.55) : 1}
              />
            </mesh>
          );
        })}
      </group>

      {/* Solid CNC Anodized Lower Chassis Ring */}
      <group position={[0, -0.96 - exp * 0.28, 0]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[1.02, 0.96, 0.26, 64]} />
          <meshPhysicalMaterial
            color={finishHex}
            metalness={finishMetalness}
            roughness={finishRoughness}
            clearcoat={0.28}
            bumpMap={brushedBump}
            bumpScale={0.004}
          />
        </mesh>

        {/* Machined Front Medallion Dock + Laser-Engraved Nameplate (zero floating corners) */}
        <group position={[0, 0, 0.985]}>
          <mesh castShadow>
            <boxGeometry args={[0.78, 0.21, 0.085]} />
            <meshStandardMaterial color="#E2E6EE" metalness={0.94} roughness={0.18} />
          </mesh>
          <mesh position={[0, 0, 0.045]}>
            <planeGeometry args={[0.73, 0.185]} />
            <meshStandardMaterial map={engravingTexture} metalness={0.48} roughness={0.34} />
          </mesh>
        </group>
      </group>

      {/* Optional CNC Titanium Isolation Plinth */}
      {hasPlinth && (
        <mesh position={[0, -1.18 - exp * 0.35, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[1.16, 1.2, 0.14, 64]} />
          <meshStandardMaterial color="#A8AEB8" metalness={0.94} roughness={0.18} />
        </mesh>
      )}

      {/* Optional Machined Wireless Volume Dial Puck */}
      {hasDial && (
        <group position={[1.52, -1.04, 0.45]}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.27, 0.29, 0.14, 40]} />
            <meshPhysicalMaterial
              color="#D8DCE4"
              metalness={0.95}
              roughness={0.16}
              clearcoat={0.3}
            />
          </mesh>
          <mesh position={[0, 0.078, 0.17]}>
            <sphereGeometry args={[0.022, 12, 12]} />
            <meshStandardMaterial color="#E04F2E" emissive="#E04F2E" emissiveIntensity={2.2} />
          </mesh>
        </group>
      )}
    </group>
  );
}

const CAMERA_PRESETS: Record<
  string,
  Record<CameraPresetKey, { pos: [number, number, number]; target: [number, number, number] }>
> = {
  'aura-one': {
    front: { pos: [0, 0.2, 5.35], target: [0, 0.05, 0] },
    angle: { pos: [3.65, 0.85, 4.45], target: [0, 0.05, 0] },
    detail: { pos: [2.45, -0.05, 2.25], target: [0.95, -0.22, 0] },
    engraving: { pos: [2.85, -0.22, 0.58], target: [1.02, -0.26, 0] },
  },
  'aura-monolith': {
    front: { pos: [0, 0.25, 5.7], target: [0, -0.02, 0] },
    angle: { pos: [3.95, 1.25, 4.75], target: [0, 0.02, 0] },
    detail: { pos: [2.2, 1.45, 2.3], target: [0, 0.78, 0] },
    engraving: { pos: [0, -0.82, 2.85], target: [0, -0.96, 0.85] },
  },
};

function CameraAndCaptureRig({
  productSlug,
  preset,
  cameraTrigger = 0,
  controlsRef,
  onRegisterCapture,
}: {
  productSlug: string;
  preset: CameraPresetKey;
  cameraTrigger?: number;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  onRegisterCapture?: (fn: () => string | null) => void;
}) {
  const { camera, gl, scene } = useThree();
  const desiredPos = useRef(new THREE.Vector3(3.65, 0.85, 4.45));
  const desiredTarget = useRef(new THREE.Vector3(0, 0.05, 0));
  const animating = useRef(false);

  useEffect(() => {
    if (!onRegisterCapture) return;
    onRegisterCapture(() => {
      gl.render(scene, camera);
      try {
        return gl.domElement.toDataURL('image/png');
      } catch {
        return null;
      }
    });
  }, [gl, scene, camera, onRegisterCapture]);

  useEffect(() => {
    const modelPresets = CAMERA_PRESETS[productSlug] ?? CAMERA_PRESETS['aura-one'];
    const p = modelPresets[preset] ?? modelPresets.angle;
    desiredPos.current.set(...p.pos);
    desiredTarget.current.set(...p.target);
    animating.current = true;
  }, [productSlug, preset, cameraTrigger]);

  useFrame((_, delta) => {
    if (!animating.current) return;
    const step = Math.min(1, delta * 5.2);
    camera.position.lerp(desiredPos.current, step);
    if (controlsRef.current) {
      controlsRef.current.target.lerp(desiredTarget.current, step);
      controlsRef.current.update();
    }
    if (camera.position.distanceTo(desiredPos.current) < 0.03) {
      animating.current = false;
    }
  });

  useEffect(() => {
    const ctrl = controlsRef.current;
    if (!ctrl) return;
    const onStart = () => {
      animating.current = false;
    };
    ctrl.addEventListener('start', onStart);
    return () => {
      ctrl.removeEventListener('start', onStart);
    };
  }, [controlsRef]);

  return null;
}

function StudioLightingRig({ preset }: { preset: StudioLightingPreset }) {
  const cfg = {
    gallery: {
      top: '#FFFFFF',
      left: '#E8EEF8',
      right: '#FFF3E8',
      rim: '#FFFFFF',
      floor: '#ECEAE3',
      topInt: 4.8,
      rimInt: 3.4,
    },
    noir: {
      top: '#F4F6FA',
      left: '#CFD8E8',
      right: '#FFE0CC',
      rim: '#FF8A65',
      floor: '#24272F',
      topInt: 5.2,
      rimInt: 4.2,
    },
    daylight: {
      top: '#FFFBF2',
      left: '#F0F5FF',
      right: '#FFF4E0',
      rim: '#FFFFFF',
      floor: '#F5F4F0',
      topInt: 5.4,
      rimInt: 2.8,
    },
    copper: {
      top: '#FFE9D6',
      left: '#FFD0B0',
      right: '#E04F2E',
      rim: '#FFF1E6',
      floor: '#2E231F',
      topInt: 4.6,
      rimInt: 4.5,
    },
  }[preset];

  return (
    <Environment resolution={256}>
      <group rotation={[-Math.PI / 4, 0, 0]}>
        {/* Overhead museum softbox */}
        <Lightformer
          form="rect"
          intensity={cfg.topInt}
          position={[0, 6, 3]}
          scale={[10, 5, 1]}
          color={cfg.top}
        />
        {/* Front key fill so anodized aluminum never crushes to pure black */}
        <Lightformer
          form="rect"
          intensity={2.6}
          position={[0, 1.5, 7]}
          scale={[9, 5, 1]}
          color="#FFFFFF"
        />
        {/* Left cool specular strip */}
        <Lightformer
          form="rect"
          intensity={3.2}
          position={[-7, 2, 1]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[7, 7, 1]}
          color={cfg.left}
        />
        {/* Right warm rim strip */}
        <Lightformer
          form="rect"
          intensity={cfg.rimInt}
          position={[7, 1.5, -1]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={[7, 6, 1]}
          color={cfg.right}
        />
        {/* Back crown halo rim light */}
        <Lightformer
          form="ring"
          intensity={3.5}
          position={[0, 3, -6]}
          scale={8}
          color={cfg.rim}
        />
        {/* Floor bounce */}
        <Lightformer
          form="ring"
          intensity={1.6}
          position={[0, -4.5, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={12}
          color={cfg.floor}
        />
      </group>
    </Environment>
  );
}

export function ThreeHardwareScene({
  productSlug,
  finishHex,
  finishMetalness = 0.86,
  finishRoughness = 0.22,
  cushionHex,
  cushionMetalness = 0.05,
  cushionRoughness = 0.76,
  cushionCode = '',
  accessoryCodes = [],
  engravingText = '',
  engravingFont = 'mono',
  cameraPreset = 'angle',
  cameraTrigger = 0,
  lightingPreset = 'gallery',
  exploded = 0,
  autoRotate = false,
  showHotspots = false,
  compact = false,
  darkStage = false,
  onRegisterCapture,
}: HardwareSceneProps) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const visible = useInView(stageRef);

  return (
    <WebGLErrorBoundary fallbackHex={finishHex}>
      <div ref={stageRef} className="h-full w-full">
        <Canvas
          frameloop={visible ? 'always' : 'never'}
          shadows
          dpr={[1, 2]}
          camera={{
            position: compact ? [3.6, 0.85, 4.7] : [3.65, 0.85, 4.45],
            fov: compact ? 40 : 37,
          }}
          gl={{
            antialias: true,
            alpha: true,
            preserveDrawingBuffer: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: darkStage ? 1.18 : 1.08,
          }}
        >
          <ambientLight intensity={darkStage ? 0.55 : 0.65} />
          <spotLight
            position={[5, 8, 6]}
            angle={0.38}
            penumbra={0.85}
            intensity={2.8}
            castShadow
            shadow-mapSize={[1024, 1024]}
          />
          <directionalLight position={[-6, 4, 4]} intensity={1.45} color="#EEF3FA" />
          <pointLight position={[0, -1.5, 4.5]} intensity={0.9} color="#FFF1E6" />

          <StudioLightingRig preset={darkStage ? 'noir' : lightingPreset} />

          {productSlug === 'aura-monolith' ? (
            <AuraMonolithSpeaker
              finishHex={finishHex}
              finishMetalness={finishMetalness}
              finishRoughness={finishRoughness}
              cushionHex={cushionHex}
              cushionMetalness={cushionMetalness}
              cushionRoughness={cushionRoughness}
              cushionCode={cushionCode}
              accessoryCodes={accessoryCodes}
              engravingText={engravingText}
              engravingFont={engravingFont}
              exploded={exploded}
              showHotspots={showHotspots}
              compact={compact}
            />
          ) : (
            <AuraOneHeadphones
              finishHex={finishHex}
              finishMetalness={finishMetalness}
              finishRoughness={finishRoughness}
              cushionHex={cushionHex}
              cushionMetalness={cushionMetalness}
              cushionRoughness={cushionRoughness}
              cushionCode={cushionCode}
              accessoryCodes={accessoryCodes}
              engravingText={engravingText}
              engravingFont={engravingFont}
              exploded={exploded}
              showHotspots={showHotspots}
              compact={compact}
            />
          )}

          <ContactShadows
            position={[0, -1.5, 0]}
            opacity={darkStage ? 0.52 : 0.3}
            scale={8}
            blur={2.4}
            far={4.5}
            color="#0A0B0D"
          />

          <OrbitControls
            ref={controlsRef}
            enablePan={false}
            enableZoom={!compact}
            autoRotate={autoRotate}
            autoRotateSpeed={1.6}
            minDistance={2.2}
            maxDistance={7.2}
            minPolarAngle={0.3}
            maxPolarAngle={Math.PI - 0.3}
            dampingFactor={0.06}
            enableDamping
          />

          {!compact && (
            <CameraAndCaptureRig
              productSlug={productSlug}
              preset={cameraPreset}
              cameraTrigger={cameraTrigger}
              controlsRef={controlsRef}
              onRegisterCapture={onRegisterCapture}
            />
          )}
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
