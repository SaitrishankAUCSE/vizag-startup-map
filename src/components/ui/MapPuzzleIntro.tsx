'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export function MapPuzzleIntro() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(false);
      return;
    }

    const done = () => setVisible(false);
    const onMapReady = () => setTimeout(done, 150);

    window.addEventListener('vsm:map-ready', onMapReady, { once: true });
    const fallback = setTimeout(done, 1100);

    return () => {
      window.removeEventListener('vsm:map-ready', onMapReady);
      clearTimeout(fallback);
    };
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <div aria-hidden="true" className="fixed inset-x-0 top-0 z-[1500] pointer-events-none">
          {/* Sleek 2.5px Enterprise Top Progress Bar */}
          <motion.div
            initial={{ scaleX: 0.12, opacity: 1 }}
            animate={{ scaleX: 0.92, opacity: 1 }}
            exit={{ scaleX: 1, opacity: 0 }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: 'left', willChange: 'transform, opacity' }}
            className="h-[2.5px] w-full bg-gradient-to-r from-[#3A0F34] via-[#EAAA00] to-[#3A0F34]"
          />

          {/* Minimal Non-Blocking Status Pill */}
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            style={{ willChange: 'transform, opacity' }}
            className="mt-3 mx-auto w-fit flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/95 border border-[#3A0F34]/15 shadow-md text-[11px] font-sans font-semibold text-[#3A0F34]"
          >
            <span className="w-2 h-2 rounded-full bg-[#EAAA00] animate-pulse" />
            <span>Loading Visakhapatnam Map…</span>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
