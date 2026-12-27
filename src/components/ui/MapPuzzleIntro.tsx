'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const COLS = 4;
const ROWS = 3;

const TILES = Array.from({ length: COLS * ROWS }, (_, idx) => {
  const row = Math.floor(idx / COLS);
  const col = idx % COLS;
  // Center-outward distance for smooth radial puzzle wave
  const dist = Math.hypot(col - 1.5, row - 1);
  // Subtle alternating puzzle-piece offset
  const offsetX = col < 2 ? -14 : 14;
  const offsetY = row < 1 ? -14 : 14;
  return { id: idx, row, col, dist, offsetX, offsetY };
});

export function MapPuzzleIntro() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    if (sessionStorage.getItem('vsm_intro_seen') === '1') return;
    sessionStorage.setItem('vsm_intro_seen', '1');
    setVisible(true);

    const timer = setTimeout(() => {
      setVisible(false);
    }, 1150);

    return () => clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[1500] pointer-events-none overflow-hidden"
        >
          {/* 4x3 GPU-composited puzzle tile grid */}
          <div className="grid grid-cols-4 grid-rows-3 w-full h-full">
            {TILES.map((tile) => (
              <motion.div
                key={tile.id}
                initial={{
                  opacity: 0.96,
                  scale: 0.94,
                  x: tile.offsetX,
                  y: tile.offsetY,
                }}
                animate={{
                  opacity: 0,
                  scale: 1.03,
                  x: 0,
                  y: 0,
                }}
                transition={{
                  duration: 0.65,
                  delay: 0.25 + tile.dist * 0.08,
                  ease: [0.22, 1, 0.36, 1],
                }}
                style={{ willChange: 'transform, opacity' }}
                className="bg-[#DDE3E8] border border-[#3A0F34]/10 backdrop-blur-md"
              />
            ))}
          </div>

          {/* Center Brand Emblem */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: [0, 1, 1, 0], scale: [0.92, 1, 1, 1.04] }}
            transition={{
              duration: 1.0,
              times: [0, 0.22, 0.68, 1],
              ease: [0.22, 1, 0.36, 1],
            }}
            style={{ willChange: 'transform, opacity' }}
            className="absolute inset-0 flex flex-col items-center justify-center"
          >
            <div className="flex items-center gap-3 px-5 py-3 rounded-2xl bg-[#3A0F34] text-white shadow-2xl border border-[#EAAA00]/30">
              <div className="w-8 h-8 rounded-xl bg-[#EAAA00] text-[#3A0F34] flex items-center justify-center font-display font-black text-base">
                V
              </div>
              <div>
                <div className="font-display font-extrabold text-sm tracking-tight text-white">
                  Vizag Startup Map
                </div>
                <div className="text-[10px] font-medium tracking-wider uppercase text-[#EAAA00]">
                  Visakhapatnam Tech Ecosystem
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
