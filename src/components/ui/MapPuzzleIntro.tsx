'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// Visakhapatnam (GVMC) city & coastline silhouette path:
// Bheemunipatnam -> Rushikonda -> Kailasagiri -> RK Beach -> Dolphin's Nose -> Yarada -> Gajuwaka -> Pendurthi -> Simhachalam -> Madhurawada -> Bheemunipatnam
const VIZAG_BORDER_PATH =
  'M 292 38 ' +
  'C 286 58, 274 74, 266 94 ' +
  'C 258 112, 248 128, 242 146 ' +
  'C 235 164, 224 176, 212 192 ' +
  'C 202 206, 198 220, 190 236 ' +
  'C 182 252, 168 264, 152 276 ' +
  'C 134 290, 114 298, 96 310 ' +
  'C 82 320, 74 334, 62 344 ' +
  'C 52 330, 44 312, 42 292 ' +
  'C 40 272, 48 250, 54 230 ' +
  'C 60 212, 68 196, 78 180 ' +
  'C 88 164, 96 146, 110 132 ' +
  'C 126 116, 146 106, 166 94 ' +
  'C 186 82, 206 68, 228 56 ' +
  'C 250 44, 272 38, 292 38 Z';

const HUB_POINTS = [
  { x: 248, y: 128, label: 'Rushikonda IT SEZ', delay: 0.7 },
  { x: 190, y: 236, label: 'City Center', delay: 1.35 },
  { x: 96, y: 310, label: 'Gajuwaka', delay: 1.9 },
];

export function MapPuzzleIntro() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(false);
      return;
    }

    const timer = setTimeout(() => {
      setVisible(false);
    }, 3000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.03 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          style={{ willChange: 'transform, opacity' }}
          className="fixed inset-0 z-[1500] pointer-events-none flex flex-col items-center justify-center bg-[#1c061a] px-6"
        >
          {/* Subtle architectural background grid */}
          <div
            className="absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage:
                'linear-gradient(to right, #EAAA00 1px, transparent 1px), linear-gradient(to bottom, #EAAA00 1px, transparent 1px)',
              backgroundSize: '48px 48px',
            }}
          />

          <div className="relative flex flex-col items-center">
            {/* Visakhapatnam City Border SVG */}
            <svg
              viewBox="0 0 340 380"
              className="w-[230px] h-[255px] sm:w-[270px] sm:h-[300px] overflow-visible"
            >
              <defs>
                <filter id="vizag-glow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Soft fill fade-in after outline draws */}
              <motion.path
                d={VIZAG_BORDER_PATH}
                fill="#EAAA00"
                initial={{ fillOpacity: 0 }}
                animate={{ fillOpacity: 0.1 }}
                transition={{ duration: 0.8, delay: 1.8, ease: 'easeOut' }}
              />

              {/* Faint guide border */}
              <path
                d={VIZAG_BORDER_PATH}
                fill="none"
                stroke="#EAAA00"
                strokeOpacity={0.14}
                strokeWidth="1.5"
              />

              {/* Animated 2.4s Visakhapatnam city border trace */}
              <motion.path
                d={VIZAG_BORDER_PATH}
                fill="none"
                stroke="#EAAA00"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                filter="url(#vizag-glow)"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 2.35, ease: [0.22, 1, 0.36, 1] }}
              />

              {/* Key Vizag hub nodes lighting up along the border */}
              {HUB_POINTS.map((pt) => (
                <motion.g
                  key={pt.label}
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.3, delay: pt.delay, ease: 'easeOut' }}
                >
                  <circle cx={pt.x} cy={pt.y} r="4.5" fill="#EAAA00" />
                  <circle cx={pt.x} cy={pt.y} r="9" fill="#EAAA00" fillOpacity={0.22} />
                </motion.g>
              ))}
            </svg>

            {/* Clean Enterprise Lockup */}
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="mt-2 text-center"
            >
              <div className="font-sans font-semibold text-lg tracking-[-0.015em] text-white">
                Vizag Startup Map
              </div>
              <div className="font-sans text-xs font-medium text-[#DDE3E8]/70 mt-0.5">
                Visakhapatnam Tech &amp; Startup Ecosystem
              </div>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
