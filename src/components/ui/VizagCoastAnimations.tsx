'use client';

import React from 'react';
import { motion } from 'framer-motion';

/**
 * 1. Footer Horizon Strip:
 * Gentle Kailasagiri + Dolphin's Nose hill silhouettes with a subtle lighthouse pulse
 * and seamless, slow-moving RK Beach wave ribbons along the top edge of the footer.
 */
export const VizagFooterHorizon: React.FC = () => {
  return (
    <div
      className="relative w-full overflow-hidden pointer-events-none select-none -mt-10 sm:-mt-12 h-14 sm:h-16"
      aria-hidden="true"
    >
      {/* Distant Kailasagiri & Dolphin's Nose Ridge */}
      <svg
        viewBox="0 0 1440 100"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-0 w-full h-full"
      >
        <defs>
          <linearGradient id="vizagFooterHillGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5C1D53" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#3A0F34" stopOpacity="0.95" />
          </linearGradient>
          <radialGradient id="vizagSunriseGlow" cx="76%" cy="52%" r="22%">
            <stop offset="0%" stopColor="#EAAA00" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#EAAA00" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Warm sunrise / lighthouse ambient glow */}
        <rect x="0" y="0" width="1440" height="100" fill="url(#vizagSunriseGlow)" />

        {/* Back Eastern Ghats / Kailasagiri silhouette */}
        <path
          d="M0,76 C120,52 210,36 330,48 C430,58 510,24 640,30 C770,36 860,64 980,44 C1090,26 1210,34 1320,50 C1375,58 1415,54 1440,58 L1440,100 L0,100 Z"
          fill="url(#vizagFooterHillGrad)"
        />

        {/* Front Dolphin's Nose headland */}
        <path
          d="M0,82 C160,72 280,58 410,68 C540,78 680,52 810,62 C940,72 1060,46 1185,54 C1290,60 1370,74 1440,70 L1440,100 L0,100 Z"
          fill="#3A0F34"
          opacity="0.88"
        />
      </svg>

      {/* Subtle pulsing lighthouse beacon on Dolphin's Nose */}
      <motion.span
        className="absolute right-[17.5%] bottom-[38%] w-1.5 h-1.5 rounded-full bg-[#EAAA00]"
        animate={{ opacity: [0.35, 1, 0.35], scale: [0.9, 1.4, 0.9] }}
        transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
        style={{ boxShadow: '0 0 10px 3px rgba(234,170,0,0.65)' }}
      />

      {/* Seamless RK Beach Back Wave */}
      <div className="absolute inset-x-0 bottom-0 h-7 overflow-hidden">
        <motion.div
          className="flex w-[200%] h-full"
          animate={{ x: ['0%', '-50%'] }}
          transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
        >
          {[0, 1].map((idx) => (
            <svg
              key={idx}
              viewBox="0 0 1440 40"
              preserveAspectRatio="none"
              className="w-1/2 h-full shrink-0"
            >
              <path
                d="M0,18 C120,6 240,30 360,18 C480,6 600,30 720,18 C840,6 960,30 1080,18 C1200,6 1320,30 1440,18 L1440,40 L0,40 Z"
                fill="#0EA5E9"
                fillOpacity="0.16"
              />
              <path
                d="M0,18 C120,6 240,30 360,18 C480,6 600,30 720,18 C840,6 960,30 1080,18 C1200,6 1320,30 1440,18"
                fill="none"
                stroke="#EAAA00"
                strokeOpacity="0.35"
                strokeWidth="1.2"
              />
            </svg>
          ))}
        </motion.div>
      </div>

      {/* Seamless RK Beach Front Wave merging into #3A0F34 */}
      <div className="absolute inset-x-0 bottom-0 h-5 overflow-hidden">
        <motion.div
          className="flex w-[200%] h-full"
          animate={{ x: ['-50%', '0%'] }}
          transition={{ duration: 17, repeat: Infinity, ease: 'linear' }}
        >
          {[0, 1].map((idx) => (
            <svg
              key={idx}
              viewBox="0 0 1440 32"
              preserveAspectRatio="none"
              className="w-1/2 h-full shrink-0"
            >
              <path
                d="M0,14 C180,26 360,2 540,14 C720,26 900,2 1080,14 C1260,26 1350,8 1440,14 L1440,32 L0,32 Z"
                fill="#3A0F34"
              />
              <path
                d="M0,14 C180,26 360,2 540,14 C720,26 900,2 1080,14 C1260,26 1350,8 1440,14"
                fill="none"
                stroke="#DDE3E8"
                strokeOpacity="0.28"
                strokeWidth="1"
              />
            </svg>
          ))}
        </motion.div>
      </div>
    </div>
  );
};

/**
 * 2. About & Grid Page Hero Divider:
 * Subtle, low-opacity layered hill ridge + animated wave line framing the hero.
 */
export const VizagHeroHorizon: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div
      className={`relative w-full h-10 sm:h-12 overflow-hidden pointer-events-none select-none opacity-25 ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1200 60"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full"
      >
        <path
          d="M0,44 C150,20 280,14 420,30 C560,46 680,10 830,24 C970,38 1090,18 1200,32 L1200,60 L0,60 Z"
          fill="#3A0F34"
          fillOpacity="0.32"
        />
        <path
          d="M0,48 C200,32 340,44 520,36 C700,28 880,46 1040,34 C1120,28 1170,34 1200,40"
          fill="none"
          stroke="#3A0F34"
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />
      </svg>

      {/* Gentle drifting wave line */}
      <motion.div
        className="absolute inset-x-0 bottom-0 flex w-[200%] h-5"
        animate={{ x: ['0%', '-50%'] }}
        transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
      >
        {[0, 1].map((idx) => (
          <svg
            key={idx}
            viewBox="0 0 1200 24"
            preserveAspectRatio="none"
            className="w-1/2 h-full shrink-0"
          >
            <path
              d="M0,12 C150,4 300,20 450,12 C600,4 750,20 900,12 C1050,4 1125,18 1200,12"
              fill="none"
              stroke="#0EA5E9"
              strokeWidth="1.6"
              strokeOpacity="0.7"
            />
          </svg>
        ))}
      </motion.div>
    </div>
  );
};

/**
 * 3a. Tiny animated wave line right next to the Coastline Proximity badge.
 */
export const CoastlineWaveAccent: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <span
      className={`inline-flex items-center overflow-hidden w-7 h-3 align-middle ${className}`}
      aria-hidden="true"
    >
      <motion.svg
        viewBox="0 0 56 14"
        className="w-14 h-3 shrink-0"
        animate={{ x: [0, -28] }}
        transition={{ duration: 2.8, repeat: Infinity, ease: 'linear' }}
      >
        <path
          d="M0,7 Q7,2 14,7 T28,7 T42,7 T56,7"
          fill="none"
          stroke="#0EA5E9"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M0,11 Q7,6 14,11 T28,11 T42,11 T56,11"
          fill="none"
          stroke="#EAAA00"
          strokeWidth="1.2"
          strokeOpacity="0.75"
          strokeLinecap="round"
        />
      </motion.svg>
    </span>
  );
};

/**
 * 3b. Delicate coastal ridge + wave divider between satellite hero and company title.
 */
export const StartupCardCoastDivider: React.FC = () => {
  return (
    <div
      className="relative w-full h-3.5 overflow-hidden bg-[#3A0F34] pointer-events-none select-none shrink-0"
      aria-hidden="true"
    >
      <motion.div
        className="flex w-[200%] h-full"
        animate={{ x: ['0%', '-50%'] }}
        transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
      >
        {[0, 1].map((idx) => (
          <svg
            key={idx}
            viewBox="0 0 600 16"
            preserveAspectRatio="none"
            className="w-1/2 h-full shrink-0"
          >
            <path
              d="M0,8 C75,2 150,14 225,8 C300,2 375,14 450,8 C525,2 562,12 600,8 L600,16 L0,16 Z"
              fill="#F2F5F7"
            />
            <path
              d="M0,8 C75,2 150,14 225,8 C300,2 375,14 450,8 C525,2 562,12 600,8"
              fill="none"
              stroke="#EAAA00"
              strokeWidth="1.4"
              strokeOpacity="0.85"
            />
          </svg>
        ))}
      </motion.div>
    </div>
  );
};

/**
 * 4. Submit Success Screen Celebration:
 * Cheerful animated Hills + Beach sunrise wave celebration when a founder submits.
 */
export const VizagSubmitCelebration: React.FC = () => {
  return (
    <div
      className="relative mx-auto w-56 h-28 rounded-2xl overflow-hidden bg-gradient-to-b from-[#FFF7DF] via-[#FDE68A]/35 to-[#E0F2FE] border border-[#EAAA00]/35 shadow-inner select-none"
      aria-hidden="true"
    >
      {/* Rising Golden Sun */}
      <motion.div
        className="absolute left-1/2 -translate-x-1/2 bottom-9 w-12 h-12 rounded-full bg-gradient-to-b from-[#FACC15] to-[#EAAA00]"
        initial={{ y: 24, opacity: 0.4, scale: 0.85 }}
        animate={{ y: 0, opacity: 1, scale: [1, 1.06, 1] }}
        transition={{
          y: { duration: 0.9, ease: 'easeOut' },
          scale: { duration: 3.2, repeat: Infinity, ease: 'easeInOut' },
        }}
        style={{ boxShadow: '0 0 24px rgba(234,170,0,0.55)' }}
      />

      {/* Celebratory Sparkles */}
      {[
        { left: '20%', top: '22%', delay: 0, color: '#EAAA00' },
        { left: '78%', top: '20%', delay: 0.5, color: '#10B981' },
        { left: '34%', top: '14%', delay: 1.0, color: '#3A0F34' },
        { left: '66%', top: '30%', delay: 0.3, color: '#0EA5E9' },
      ].map((dot, i) => (
        <motion.span
          key={i}
          className="absolute w-1.5 h-1.5 rounded-full"
          style={{ left: dot.left, top: dot.top, backgroundColor: dot.color }}
          animate={{ y: [0, -6, 0], opacity: [0.3, 1, 0.3], scale: [0.8, 1.3, 0.8] }}
          transition={{ duration: 2.4, delay: dot.delay, repeat: Infinity, ease: 'easeInOut' }}
        />
      ))}

      {/* Kailasagiri Hills Silhouette */}
      <svg
        viewBox="0 0 240 60"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-4 w-full h-14"
      >
        <path
          d="M0,46 C35,24 68,18 102,32 C132,44 164,14 198,26 C218,33 230,36 240,34 L240,60 L0,60 Z"
          fill="#3A0F34"
          fillOpacity="0.82"
        />
        <path
          d="M0,50 C48,38 82,42 124,34 C166,26 202,42 240,38 L240,60 L0,60 Z"
          fill="#5C1D53"
        />
      </svg>

      {/* Sparkling RK Beach Waves */}
      <div className="absolute inset-x-0 bottom-0 h-7 overflow-hidden">
        <motion.div
          className="flex w-[200%] h-full"
          animate={{ x: ['0%', '-50%'] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
        >
          {[0, 1].map((idx) => (
            <svg
              key={idx}
              viewBox="0 0 240 28"
              preserveAspectRatio="none"
              className="w-1/2 h-full shrink-0"
            >
              <path
                d="M0,10 C30,2 60,18 90,10 C120,2 150,18 180,10 C210,2 225,14 240,10 L240,28 L0,28 Z"
                fill="#0EA5E9"
                fillOpacity="0.85"
              />
              <path
                d="M0,16 C35,24 70,8 105,16 C140,24 175,8 210,16 C225,20 232,16 240,16 L240,28 L0,28 Z"
                fill="#0284C7"
              />
              <path
                d="M0,10 C30,2 60,18 90,10 C120,2 150,18 180,10 C210,2 225,14 240,10"
                fill="none"
                stroke="#FFFFFF"
                strokeOpacity="0.75"
                strokeWidth="1.4"
              />
            </svg>
          ))}
        </motion.div>
      </div>
    </div>
  );
};
