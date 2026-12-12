"use client";

import React, { useEffect, useRef } from "react";

/**
 * High-speed 60fps zero-allocation HTML5 Canvas pixel-block background animation
 * tailored for the Hero fiery bookend surface.
 * Attenuates alpha behind the center copy zone so pixel typography stays 100% legible.
 */
export function HeroPixelBlocks() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const CELL_PITCH = 14; // 11px crisp square block + 3px grid gap
    const BLOCK_SIZE = 11;

    let cols = 0;
    let rows = 0;
    let width = 0;
    let height = 0;
    let pulseEnergies = new Float32Array(0);
    let cellTone = new Uint8Array(0); // 0 = warm white highlight, 1 = obsidian micro-etch

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cols = Math.ceil(width / CELL_PITCH);
      rows = Math.ceil(height / CELL_PITCH);
      const total = cols * rows;
      pulseEnergies = new Float32Array(total);
      cellTone = new Uint8Array(total);

      for (let i = 0; i < total; i++) {
        cellTone[i] = (i * 17 + 5) % 4 === 0 ? 1 : 0;
        if (Math.random() < 0.08) {
          pulseEnergies[i] = Math.random() * 0.85;
        }
      }
    };

    resize();

    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => resize())
        : null;
    if (ro && canvas.parentElement) {
      ro.observe(canvas.parentElement);
    }

    let rafId = 0;
    let lastTime = performance.now();

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const t = now * 0.001;

      ctx.clearRect(0, 0, width, height);

      const total = cols * rows;
      // Fast micro-block ignitions every frame (~90 ignitions/sec across grid)
      if (!reducedMotion && total > 0) {
        const spawns = Math.max(1, Math.floor(total * dt * 0.36));
        for (let s = 0; s < spawns; s++) {
          const idx = Math.floor(Math.random() * total);
          pulseEnergies[idx] = 1.0;
        }
      }

      const cx = width * 0.5;
      const cy = height * 0.46;
      const rx = Math.max(180, width * 0.36);
      const ry = Math.max(110, height * 0.42);

      for (let r = 0; r < rows; r++) {
        const y = r * CELL_PITCH;
        const dy = (y + BLOCK_SIZE * 0.5 - cy) / ry;

        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          const x = c * CELL_PITCH;

          // Decay pulse smoothly & briskly
          let energy = pulseEnergies[idx];
          if (!reducedMotion && energy > 0) {
            energy = Math.max(0, energy - dt * 2.6);
            pulseEnergies[idx] = energy;
          }

          // Fast diagonal travelling wave
          const wave = Math.sin(c * 0.24 - r * 0.32 - t * 4.2);
          const waveContribution = wave > 0.35 ? (wave - 0.35) * 0.12 : 0;

          // Attenuate directly behind central headline for crystal-clear readability
          const dx = (x + BLOCK_SIZE * 0.5 - cx) / rx;
          const distSq = dx * dx + dy * dy;
          const centerMask = distSq < 1 ? 0.28 + 0.72 * distSq : 1.0;

          const rawAlpha = (energy * 0.15 + waveContribution) * centerMask;
          if (rawAlpha < 0.012) continue;

          if (cellTone[idx] === 1) {
            ctx.fillStyle = `rgba(11, 10, 12, ${(rawAlpha * 0.75).toFixed(3)})`;
          } else {
            ctx.fillStyle = `rgba(255, 250, 240, ${rawAlpha.toFixed(3)})`;
          }
          ctx.fillRect(x, y, BLOCK_SIZE, BLOCK_SIZE);
        }
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none z-[2]"
    />
  );
}
