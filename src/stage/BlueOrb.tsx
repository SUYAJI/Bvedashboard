// Blue's presence: a small luminous sphere drawn on a canvas, with slow internal
// drift and a brighter, quicker breath while Blue is "speaking". No image assets.
import { useEffect, useRef } from 'react';

export function BlueOrb({
  size = 32,
  speaking = false,
  className = '',
}: {
  size?: number;
  speaking?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const speakRef = useRef(speaking);
  speakRef.current = speaking;
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext('2d')!;
    let raf = 0;
    const t0 = performance.now();
    const draw = (now: number) => {
      const t = (now - t0) / 1000;
      const sp = speakRef.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);
      const c = size / 2;
      const breath = reduce ? 0 : Math.sin(t * (sp ? 5.5 : 1.6)) * (sp ? 0.08 : 0.035);
      const r = c * (0.62 + breath);
      // halo
      const halo = ctx.createRadialGradient(c, c, r * 0.6, c, c, c);
      halo.addColorStop(0, `rgba(111, 155, 255, ${sp ? 0.55 : 0.35})`);
      halo.addColorStop(1, 'rgba(111, 155, 255, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(c, c, c, 0, Math.PI * 2);
      ctx.fill();
      // body
      const dx = reduce ? -0.3 : Math.cos(t * 0.7) * 0.25,
        dy = reduce ? -0.3 : Math.sin(t * 0.9) * 0.25;
      const body = ctx.createRadialGradient(c + dx * r, c + dy * r, r * 0.1, c, c, r);
      body.addColorStop(0, '#dbe6ff');
      body.addColorStop(0.35, '#6f9bff');
      body.addColorStop(0.8, '#1e5bd6');
      body.addColorStop(1, '#0f2f7a');
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.arc(c, c, r, 0, Math.PI * 2);
      ctx.fill();
      // slow inner current
      if (!reduce) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(c, c, r, 0, Math.PI * 2);
        ctx.clip();
        ctx.strokeStyle = 'rgba(255,255,255,0.18)';
        ctx.lineWidth = Math.max(1, size * 0.04);
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          const ph = t * 0.6 + k * 2.1;
          ctx.ellipse(
            c + Math.cos(ph) * r * 0.3,
            c + Math.sin(ph * 0.8) * r * 0.3,
            r * (0.9 - k * 0.2),
            r * (0.35 + 0.1 * k),
            ph * 0.5,
            0,
            Math.PI * 2,
          );
          ctx.stroke();
        }
        ctx.restore();
      }
      // rim light
      ctx.strokeStyle = 'rgba(200, 220, 255, 0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(c, c, r, 0, Math.PI * 2);
      ctx.stroke();
      if (!reduce) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [size]);
  return (
    <canvas
      ref={ref}
      className={className}
      style={{ width: size, height: size, display: 'inline-block', verticalAlign: 'middle' }}
      aria-hidden="true"
    />
  );
}
