'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const COLS = 4;
const ROWS = 3;

const TILES = Array.from({ length: COLS * ROWS }, (_, idx) => {
  const row = Math.floor(idx / COLS);
  const col = idx % COLS;
  const dist = Math.hypot(col - 1.5, row - 1);
  return { id: idx, dist };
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
      setTimeout(() => setPhase('done'), 900);
    };

    const onMapReady = () => {
      // Short breath so first paint of tiles + markers settles before peeling
      setTimeout(startReveal, 180);
    };

    window.addEventListener('vsm:map-ready', onMapReady, { once: true });
    // Safety fallback so intro never hangs even on slow networks
    const fallbackTimer = setTimeout(startReveal, 1400);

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
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[1500] pointer-events-none overflow-hidden"
        >
          {/* 4x3 pure GPU-composited puzzle tiles (no backdrop-blur for 60fps smoothness) */}
          <div className="grid grid-cols-4 grid-rows-3 w-full h-full">
            {TILES.map((tile) => (
              <motion.div
                key={tile.id}
                initial={{ opacity: 1, scale: 1 }}
                animate={
                  phase === 'revealing'
                    ? { opacity: 0, scale: 0.86 }
                    : { opacity: 1, scale: 1 }
                }
                transition={{
                  duration: 0.52,
                  delay: phase === 'revealing' ? tile.dist * 0.065 : 0,
                  ease: [0.22, 1, 0.36, 1],
                }}
                style={{ willChange: 'transform, opacity' }}
                className="bg-[#DDE3E8] border border-[#3A0F34]/8"
              />
            ))}
          </div>

          {/* Center Brand Emblem */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={
              phase === 'revealing'
                ? { opacity: 0, scale: 1.04 }
                : { opacity: 1, scale: 1 }
            }
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            style={{ willChange: 'transform, opacity' }}
            className="absolute inset-0 flex items-center justify-center"
          >
            <div className="flex items-center gap-3 px-5 py-3 rounded-2xl bg-[#3A0F34] text-white shadow-xl border border-[#EAAA00]/30">
              <div className="w-8 h-8 rounded-xl bg-[#EAAA00] text-[#3A0F34] flex items-center justify-center font-display font-black text-base">
                V
              </div>
              <div>
                <div className="font-display font-extrabold text-sm tracking-tight text-white">
                  Vizag Startup Map
                </div>
                <div className="text-[10px] font-medium tracking-wider uppercase text-[#EAAA00]">
                  Loading Ecosystem…
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
