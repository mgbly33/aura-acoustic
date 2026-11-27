import { useEffect, useRef } from 'react';

export function AcousticWaveCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId = 0;
    let width = (canvas.width = canvas.offsetWidth * window.devicePixelRatio);
    let height = (canvas.height = canvas.offsetHeight * window.devicePixelRatio);

    const mouse = { x: 0.5, y: 0.5, targetX: 0.5, targetY: 0.5, energy: 0 };

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.offsetWidth * window.devicePixelRatio;
      height = canvas.height = canvas.offsetHeight * window.devicePixelRatio;
    };

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.targetX = (e.clientX - rect.left) / Math.max(1, rect.width);
      mouse.targetY = (e.clientY - rect.top) / Math.max(1, rect.height);
      mouse.energy = Math.min(1, mouse.energy + 0.22);
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });

    let time = 0;

    const render = () => {
      time += 0.012;
      mouse.x += (mouse.targetX - mouse.x) * 0.06;
      mouse.y += (mouse.targetY - mouse.y) * 0.06;
      mouse.energy *= 0.97;

      ctx.clearRect(0, 0, width, height);

      // Subtle architectural radial spotlight
      const grad = ctx.createRadialGradient(
        width * (0.55 + (mouse.x - 0.5) * 0.15),
        height * (0.48 + (mouse.y - 0.5) * 0.15),
        width * 0.04,
        width * 0.5,
        height * 0.5,
        width * 0.65
      );
      grad.addColorStop(0, 'rgba(224, 79, 46, 0.09)');
      grad.addColorStop(0.42, 'rgba(142, 146, 153, 0.05)');
      grad.addColorStop(1, 'rgba(17, 18, 20, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Standing acoustic contour waves
      const lineCount = 16;
      const dpr = window.devicePixelRatio || 1;
      for (let i = 0; i < lineCount; i++) {
        const progress = i / (lineCount - 1);
        const baseY = height * (0.16 + progress * 0.68);
        const isAccent = i === 7 || i === 8;

        ctx.beginPath();
        ctx.lineWidth = (isAccent ? 1.35 : 0.8) * dpr;
        ctx.strokeStyle = isAccent
          ? `rgba(224, 79, 46, ${0.22 + mouse.energy * 0.25})`
          : `rgba(245, 244, 240, ${0.045 + Math.sin(progress * Math.PI) * 0.075})`;

        const steps = 90;
        for (let s = 0; s <= steps; s++) {
          const u = s / steps;
          const x = u * width;

          const distFromMouse = Math.hypot(u - mouse.x, progress - mouse.y);
          const ripple =
            Math.sin(distFromMouse * 18 - time * 3.8) *
            Math.exp(-distFromMouse * 3.6) *
            (18 + mouse.energy * 36) *
            dpr;

          const standingWave =
            Math.sin(u * Math.PI * (3.2 + (i % 3) * 0.6) + time * (0.85 + progress * 0.45) + i * 0.55) *
            Math.sin(u * Math.PI) *
            (16 + Math.sin(time + i) * 7) *
            dpr;

          const harmonic =
            Math.cos(u * Math.PI * 7 - time * 1.3 + i * 0.3) *
            Math.sin(u * Math.PI) *
            5.5 *
            dpr;

          const y = baseY + standingWave + harmonic + ripple;
          if (s === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      animationId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    />
  );
}
