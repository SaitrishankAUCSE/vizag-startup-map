'use client';

import React from 'react';
import { motion } from 'framer-motion';

export type ErrorCreatureMood = 'not_found' | 'network' | 'empty' | 'server';

interface VizagErrorCreatureProps {
  mood?: ErrorCreatureMood;
  title?: string;
  subtitle?: string;
  compact?: boolean;
}

const DEFAULT_COPY: Record<ErrorCreatureMood, { badge: string; title: string; subtitle: string }> = {
  not_found: {
    badge: '404 · LOST AT RK BEACH',
    title: "Even Kailasagiri's tallest hill couldn't spot this!",
    subtitle: 'This company or page may have sailed past Dolphin’s Nose — or hasn’t docked on the map yet.',
  },
  network: {
    badge: 'CONNECTION SPLASHED',
    title: 'A Rushikonda wave splashed our Wi-Fi!',
    subtitle: 'Our signal got tangled in the sea breeze. Check your internet or tap Try Again.',
  },
  empty: {
    badge: 'EMPTY SHORE',
    title: 'Not even a seashell matched that!',
    subtitle: 'HillWave searched from Gajuwaka to Bheemili and came back with sandy flippers.',
  },
  server: {
    badge: 'COASTAL HICCUP',
    title: 'A sudden sea breeze rattled the servers!',
    subtitle: 'HillWave is grabbing a quick filter coffee and patching things right up.',
  },
};

export const VizagErrorCreature: React.FC<VizagErrorCreatureProps> = ({
  mood = 'not_found',
  title,
  subtitle,
  compact = false,
}) => {
  const copy = DEFAULT_COPY[mood];

  return (
    <div className="flex flex-col items-center text-center select-none">
      {/* Animated Beach + Hills Creature ("HillWave") */}
      <motion.div
        animate={{ y: [0, -6, 0] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
        className={`relative ${compact ? 'w-28 h-24' : 'w-40 h-32'} mb-3`}
      >
        <svg viewBox="0 0 180 145" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full drop-shadow-sm">
          {/* Warm Marigold Sun peeking behind the hill */}
          <motion.circle
            cx="132"
            cy="34"
            r="16"
            fill="#EAAA00"
            animate={{ scale: [1, 1.08, 1], opacity: [0.9, 1, 0.9] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
          />

          {/* Little side hill (Simhachalam/Kailasagiri twin peak) */}
          <path
            d="M24 106 C34 62, 58 54, 74 90 L86 106 Z"
            fill="#561B4D"
          />

          {/* Main cute Hill Creature body */}
          <path
            d="M44 108 C50 38, 126 34, 138 108 Z"
            fill="#3A0F34"
          />

          {/* Cute grassy / sandy highlight on top of the hill */}
          <path
            d="M78 48 C88 43, 102 44, 110 52 C102 55, 86 55, 78 48 Z"
            fill="#EAAA00"
            opacity="0.9"
          />

          {/* Expressive Blinking Eyes */}
          <motion.g
            animate={{ scaleY: [1, 1, 0.1, 1, 1] }}
            transition={{ duration: 3.8, repeat: Infinity, times: [0, 0.45, 0.5, 0.55, 1] }}
            style={{ transformOrigin: '92px 76px' }}
          >
            <circle cx="80" cy="76" r="5" fill="#FFFFFF" />
            <circle cx="104" cy="76" r="5" fill="#FFFFFF" />
            <circle cx={mood === 'network' ? 81.5 : 80.5} cy="76" r="2.4" fill="#18181B" />
            <circle cx={mood === 'network' ? 105.5 : 104.5} cy="76" r="2.4" fill="#18181B" />
          </motion.g>

          {/* Rosy cheeks */}
          <ellipse cx="70" cy="83" rx="4.5" ry="2.5" fill="#F472B6" opacity="0.55" />
          <ellipse cx="114" cy="83" rx="4.5" ry="2.5" fill="#F472B6" opacity="0.55" />

          {/* Funny mouth expression by mood */}
          {mood === 'network' ? (
            <path d="M86 87 Q89 83 92 87 Q95 91 98 87" stroke="#EAAA00" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          ) : mood === 'empty' ? (
            <circle cx="92" cy="88" r="3" fill="#EAAA00" />
          ) : (
            <path d="M85 86 Q92 92 99 86" stroke="#EAAA00" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          )}

          {/* Tiny waving Beach-Sand Flippers / Arms */}
          <motion.path
            d="M46 92 Q32 82 28 90"
            stroke="#EAAA00"
            strokeWidth="4.5"
            strokeLinecap="round"
            animate={{ rotate: [0, -14, 0] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: '46px 92px' }}
          />
          <motion.path
            d="M136 92 Q150 80 154 88"
            stroke="#EAAA00"
            strokeWidth="4.5"
            strokeLinecap="round"
            animate={{ rotate: [0, 14, 0] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}
            style={{ transformOrigin: '136px 92px' }}
          />

          {/* Bobbing Beach Wave Skirt at the feet */}
          <motion.path
            d="M14 112 Q32 100 50 112 T86 112 T122 112 T166 112 L166 132 L14 132 Z"
            fill="#38BDF8"
            opacity="0.85"
            animate={{ x: [-3, 3, -3] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.path
            d="M10 120 Q30 110 50 120 T90 120 T130 120 T170 120 L170 138 L10 138 Z"
            fill="#DDE3E8"
            opacity="0.9"
            animate={{ x: [3, -3, 3] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
          />

          {/* Little Wi-Fi / Question bubble above head */}
          {mood === 'network' && (
            <motion.text
              x="140"
              y="58"
              fontSize="14"
              fontWeight="800"
              fill="#3A0F34"
              animate={{ opacity: [0.4, 1, 0.4], y: [58, 54, 58] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            >
              ~?
            </motion.text>
          )}
          {mood === 'not_found' && (
            <motion.text
              x="138"
              y="58"
              fontSize="15"
              fontWeight="900"
              fill="#3A0F34"
              animate={{ rotate: [-8, 8, -8] }}
              transition={{ duration: 2, repeat: Infinity }}
              style={{ transformOrigin: '142px 52px' }}
            >
              ?
            </motion.text>
          )}
        </svg>
      </motion.div>

      <span className="font-sans font-bold text-[10px] uppercase tracking-[0.22em] text-[#3A0F34]/65 mb-1.5">
        {copy.badge}
      </span>
      <h2 className={`font-display font-extrabold text-[#3A0F34] tracking-tight leading-tight ${compact ? 'text-lg sm:text-xl' : 'text-2xl sm:text-4xl'}`}>
        {title || copy.title}
      </h2>
      <p className={`font-sans text-[#3A0F34]/75 mt-2 max-w-md ${compact ? 'text-xs' : 'text-sm sm:text-base'}`}>
        {subtitle || copy.subtitle}
      </p>
    </div>
  );
};
