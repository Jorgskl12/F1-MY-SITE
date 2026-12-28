// src/components/AmbientBackground.jsx
// Ultra-smooth 60fps high-DPI canvas aerodynamic streamlines & pure obsidian carbon depth
import React, { useEffect, useRef } from 'react';

export function AmbientBackground() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let paused = false;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });

    const onVisibility = () => {
      paused = document.hidden;
    };
    document.addEventListener('visibilitychange', onVisibility);

    // Subtle CFD wind-tunnel aerodynamic streamlines
    const streams = [
      { yFrac: 0.24, amp: 26, freq: 0.0022, speed: 0.00028, phase: 0.2, width: 1.0, crimson: true, alpha: 0.14 },
      { yFrac: 0.34, amp: 20, freq: 0.0026, speed: 0.00022, phase: 1.4, width: 0.75, crimson: false, alpha: 0.048 },
      { yFrac: 0.50, amp: 30, freq: 0.0019, speed: 0.00018, phase: 2.7, width: 0.85, crimson: false, alpha: 0.042 },
      { yFrac: 0.66, amp: 22, freq: 0.0024, speed: 0.00025, phase: 4.1, width: 0.75, crimson: false, alpha: 0.045 },
      { yFrac: 0.78, amp: 18, freq: 0.0021, speed: 0.00016, phase: 5.3, width: 0.9, crimson: true, alpha: 0.085 },
    ];

    const evalStreamY = (s, x, t) => {
      const nX = x * s.freq;
      const slow = t * s.speed;
      return (
        height * s.yFrac +
        Math.sin(nX + slow + s.phase) * s.amp +
        Math.cos(nX * 0.55 - slow * 0.7 + s.phase * 1.3) * (s.amp * 0.45)
      );
    };

    const drawFrame = (t) => {
      ctx.clearRect(0, 0, width, height);

      // Soft horizon light sweep (pure obsidian + subtle zenith crimson/platinum atmospheric glow)
      const horizonShift = Math.sin(t * 0.00012) * width * 0.08;
      const glow = ctx.createRadialGradient(
        width * 0.52 + horizonShift,
        height * 0.12,
        0,
        width * 0.52 + horizonShift,
        height * 0.12,
        Math.max(width, height) * 0.65
      );
      glow.addColorStop(0, 'rgba(225, 6, 0, 0.055)');
      glow.addColorStop(0.38, 'rgba(255, 255, 255, 0.016)');
      glow.addColorStop(1, 'rgba(5, 5, 6, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      // Subtle architectural micro-horizon hairline (stationary, ultra faint)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.025)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      const midY = Math.round(height * 0.5) + 0.5;
      ctx.moveTo(0, midY);
      ctx.lineTo(width, midY);
      ctx.stroke();

      // Continuous flowing aerodynamic streamlines
      const step = Math.max(24, Math.floor(width / 44));
      for (let i = 0; i < streams.length; i++) {
        const s = streams[i];
        const grad = ctx.createLinearGradient(0, 0, width, 0);
        if (s.crimson) {
          grad.addColorStop(0, 'rgba(225, 6, 0, 0)');
          grad.addColorStop(0.18, `rgba(225, 6, 0, ${s.alpha * 0.65})`);
          grad.addColorStop(0.5, `rgba(225, 6, 0, ${s.alpha})`);
          grad.addColorStop(0.82, `rgba(255, 255, 255, ${s.alpha * 0.35})`);
          grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        } else {
          grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
          grad.addColorStop(0.22, `rgba(255, 255, 255, ${s.alpha * 0.7})`);
          grad.addColorStop(0.55, `rgba(255, 255, 255, ${s.alpha})`);
          grad.addColorStop(0.85, `rgba(255, 255, 255, ${s.alpha * 0.5})`);
          grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        }

        ctx.strokeStyle = grad;
        ctx.lineWidth = s.width;
        ctx.beginPath();

        let prevX = 0;
        let prevY = evalStreamY(s, 0, t);
        ctx.moveTo(prevX, prevY);

        for (let x = step; x <= width + step; x += step) {
          const y = evalStreamY(s, x, t);
          const midX = (prevX + x) * 0.5;
          const cpY = (prevY + y) * 0.5;
          ctx.quadraticCurveTo(prevX, prevY, midX, cpY);
          prevX = x;
          prevY = y;
        }
        ctx.lineTo(width, evalStreamY(s, width, t));
        ctx.stroke();

        // Ultra-delicate telemetry particle gliding along primary crimson & top silver filament
        if (!reducedMotion && (i === 0 || i === 2 || i === 4)) {
          const progress = ((t * (0.000045 + i * 0.000008)) + i * 0.33) % 1;
          const px = progress * width;
          const py = evalStreamY(s, px, t);
          const edgeFade = Math.sin(progress * Math.PI);

          // Tiny crisp trail
          const trailLen = 70;
          const tx = Math.max(0, px - trailLen);
          const ty = evalStreamY(s, tx, t);
          const trailGrad = ctx.createLinearGradient(tx, ty, px, py);
          const baseRgb = s.crimson ? '225, 6, 0' : '244, 244, 245';
          trailGrad.addColorStop(0, `rgba(${baseRgb}, 0)`);
          trailGrad.addColorStop(1, `rgba(${baseRgb}, ${(s.crimson ? 0.42 : 0.22) * edgeFade})`);
          ctx.strokeStyle = trailGrad;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(px, py);
          ctx.stroke();

          // Sharp 2px micro-marker
          ctx.fillStyle = `rgba(${baseRgb}, ${(s.crimson ? 0.72 : 0.38) * edgeFade})`;
          ctx.fillRect(px - 1, py - 1, 2, 2);
        }
      }
    };

    if (reducedMotion) {
      drawFrame(12000);
    } else {
      let start = performance.now();
      const loop = (now) => {
        if (!paused) {
          drawFrame(now - start);
        }
        rafId = window.requestAnimationFrame(loop);
      };
      rafId = window.requestAnimationFrame(loop);
    }

    return () => {
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none bg-[#050506]"
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 90% 80% at 50% 45%, transparent 48%, rgba(5, 5, 6, 0.72) 100%)',
        }}
      />
    </div>
  );
}
