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
  { x: 248, y: 128, label: 'Rushikonda IT SEZ', dx: 12, dy: 4, delay: 0.65 },
  { x: 190, y: 236, label: 'City Center', dx: 12, dy: 4, delay: 1.25 },
  { x: 96, y: 310, label: 'Gajuwaka', dx: -64, dy: -10, delay: 1.85 },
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
          className="fixed inset-0 z-[1500] pointer-events-none flex flex-col items-center justify-center bg-[#190517] px-6 overflow-hidden"
        >
          {/* Subtle architectural background grid */}
          <div
            className="absolute inset-0 opacity-[0.055]"
            style={{
              backgroundImage:
                'linear-gradient(to right, #EAAA00 1px, transparent 1px), linear-gradient(to bottom, #EAAA00 1px, transparent 1px)',
              backgroundSize: '56px 56px',
            }}
          />

          {/* Soft ambient spotlight behind city silhouette */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 50% 46%, rgba(234, 170, 0, 0.14) 0%, rgba(58, 15, 52, 0.35) 42%, transparent 72%)',
            }}
          />

          <div className="relative flex flex-col items-center">
            {/* Large, Crisp Visakhapatnam City Border SVG */}
            <svg
              viewBox="0 0 340 380"
              className="w-[300px] h-[335px] sm:w-[370px] sm:h-[410px] md:w-[420px] md:h-[465px] overflow-visible"
            >
              <defs>
                <filter id="vizag-glow" x="-25%" y="-25%" width="150%" height="150%">
                  <feGaussianBlur stdDeviation="3.5" result="blur" />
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
                animate={{ fillOpacity: 0.11 }}
                transition={{ duration: 0.85, delay: 1.75, ease: 'easeOut' }}
              />

              {/* Faint precision guide contour */}
              <path
                d={VIZAG_BORDER_PATH}
                fill="none"
                stroke="#EAAA00"
                strokeOpacity={0.18}
                strokeWidth="1.2"
                strokeDasharray="4 6"
              />

              {/* Animated 2.35s crisp Visakhapatnam city border trace */}
              <motion.path
                d={VIZAG_BORDER_PATH}
                fill="none"
                stroke="#EAAA00"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                filter="url(#vizag-glow)"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 2.35, ease: [0.22, 1, 0.36, 1] }}
              />

              {/* Key Vizag hub nodes + crisp labels lighting up along the border */}
              {HUB_POINTS.map((pt) => (
                <motion.g
                  key={pt.label}
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.35, delay: pt.delay, ease: 'easeOut' }}
                >
                  <circle cx={pt.x} cy={pt.y} r="4.5" fill="#EAAA00" />
                  <circle cx={pt.x} cy={pt.y} r="10" fill="#EAAA00" fillOpacity={0.22} />
                  <text
                    x={pt.x + pt.dx}
                    y={pt.y + pt.dy}
                    fill="#DDE3E8"
                    fontSize="10"
                    fontWeight="600"
                    className="font-sans select-none"
                    style={{ letterSpacing: '0.02em' }}
                  >
                    {pt.label}
                  </text>
                </motion.g>
              ))}
            </svg>

            {/* Clean Enterprise Lockup */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="mt-1 text-center"
            >
              <div className="font-sans font-semibold text-xl sm:text-2xl tracking-[-0.02em] text-white">
                Vizag Startup Map
              </div>
              <div className="font-sans text-xs sm:text-sm font-medium text-[#DDE3E8]/75 mt-1">
                Visakhapatnam Tech &amp; Startup Ecosystem
              </div>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
