'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const COLS = 6;
const ROWS = 4;

const TILES = Array.from({ length: COLS * ROWS }, (_, idx) => {
  const row = Math.floor(idx / COLS);
  const col = idx % COLS;
  // Diagonal coastal sweep from Rushikonda (top-right) across Vizag
  const sweep = (COLS - 1 - col) * 0.55 + row * 0.75;
  const isAccent = (row + col) % 2 === 0;
  return { id: idx, row, col, sweep, isAccent };
});

export function MapPuzzleIntro() {
  const [phase, setPhase] = useState<'loading' | 'revealing' | 'done'>('loading');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setPhase('done');
      return;
    }

    let revealStarted = false;
    const startReveal = () => {
      if (revealStarted) return;
      revealStarted = true;
      setPhase('revealing');
      setTimeout(() => setPhase('done'), 1050);
    };

    const onMapReady = () => {
      setTimeout(startReveal, 160);
    };

    window.addEventListener('vsm:map-ready', onMapReady, { once: true });
    const fallbackTimer = setTimeout(startReveal, 1350);

    return () => {
      window.removeEventListener('vsm:map-ready', onMapReady);
      clearTimeout(fallbackTimer);
    };
  }, []);

  return (
    <AnimatePresence>
      {phase !== 'done' && (
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          style={{ perspective: 1200 }}
          className="fixed inset-0 z-[1500] pointer-events-none overflow-hidden"
        >
          {/* 6x4 GPU-composited architectural puzzle grid */}
          <div className="grid grid-cols-6 grid-rows-4 w-full h-full">
            {TILES.map((tile) => (
              <motion.div
                key={tile.id}
                initial={{ opacity: 1, scale: 1, rotateX: 0, y: 0 }}
                animate={
                  phase === 'revealing'
                    ? { opacity: 0, scale: 0.78, rotateX: 16, y: -12 }
                    : { opacity: 1, scale: 1, rotateX: 0, y: 0 }
                }
                transition={{
                  duration: 0.52,
                  delay: phase === 'revealing' ? tile.sweep * 0.055 : 0,
                  ease: [0.22, 1, 0.36, 1],
                }}
                style={{ willChange: 'transform, opacity' }}
                className={`relative border border-[#EAAA00]/12 ${
                  tile.isAccent
                    ? 'bg-gradient-to-br from-[#2b0a26] to-[#3A0F34]'
                    : 'bg-gradient-to-br from-[#350d2f] to-[#240820]'
                }`}
              >
                {/* Subtle blueprint crosshair dot in corner */}
                <span className="absolute top-2 left-2 w-1 h-1 rounded-full bg-[#EAAA00]/25" />
              </motion.div>
            ))}
          </div>

          {/* Center Crisp Brand Lockup */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 8 }}
            animate={
              phase === 'revealing'
                ? { opacity: 0, scale: 1.06, y: -8 }
                : { opacity: 1, scale: 1, y: 0 }
            }
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            style={{ willChange: 'transform, opacity' }}
            className="absolute inset-0 flex flex-col items-center justify-center px-4"
          >
            <div className="relative flex items-center gap-3.5 px-6 py-4 rounded-2xl bg-[#1f061c]/95 border border-[#EAAA00]/40 shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
              <div className="relative w-10 h-10 rounded-xl bg-[#EAAA00] text-[#3A0F34] flex items-center justify-center font-display font-black text-xl shadow-md">
                V
                <span className="absolute -inset-1 rounded-xl border border-[#EAAA00]/50 animate-ping opacity-40" />
              </div>
              <div>
                <div className="font-display font-extrabold text-base tracking-tight text-white">
                  Vizag Startup Map
                </div>
                <div className="flex items-center gap-2 text-[10px] font-semibold tracking-[0.18em] uppercase text-[#EAAA00] mt-0.5">
                  <span>17.78° N · 83.37° E</span>
                  <span className="text-white/30">•</span>
                  <span className="text-[#DDE3E8]/80">Rushikonda &amp; Vizag</span>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
