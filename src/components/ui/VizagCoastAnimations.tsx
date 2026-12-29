'use client';

import React from 'react';
import { motion } from 'framer-motion';

/**
 * Shared SVG filter for subtle organic pencil-grain wobble on strokes.
 */
const PencilFilterDefs: React.FC<{ id: string }> = ({ id }) => (
  <defs>
    <filter id={id} x="-5%" y="-10%" width="110%" height="120%">
      <feTurbulence
        type="fractalNoise"
        baseFrequency="0.035"
        numOctaves="2"
        seed="7"
        result="noise"
      />
      <feDisplacementMap
        in="SourceGraphic"
        in2="noise"
        scale="1.4"
        xChannelSelector="R"
        yChannelSelector="G"
      />
    </filter>
  </defs>
);

/**
 * 1. Footer Horizon Strip:
 * Pencil-drawn Kailasagiri & Dolphin's Nose contour sketch with fine hatching,
 * a hand-sketched lighthouse beacon, and gently rippling RK Beach wave strokes.
 */
export const VizagFooterHorizon: React.FC = () => {
  return (
    <div
      className="relative w-full overflow-hidden pointer-events-none select-none -mt-8 sm:-mt-10 md:-mt-12 h-12 sm:h-16 md:h-20"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1440 110"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-0 w-full h-full"
      >
        <PencilFilterDefs id="vizag-footer-pencil" />
        <defs>
          <radialGradient id="vizagFooterSketchGlow" cx="79%" cy="48%" r="20%">
            <stop offset="0%" stopColor="#EAAA00" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#EAAA00" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect x="0" y="0" width="1440" height="110" fill="url(#vizagFooterSketchGlow)" />

        {/* Soft graphite wash fill under the hills */}
        <path
          d="M0,80 C120,56 210,38 330,50 C430,60 510,26 640,32 C770,38 860,66 980,46 C1090,28 1210,36 1320,52 C1375,60 1415,56 1440,60 L1440,110 L0,110 Z"
          fill="#3A0F34"
          fillOpacity="0.48"
        />
        <path
          d="M0,86 C160,74 280,60 410,70 C540,80 680,54 810,64 C940,74 1060,48 1185,56 C1290,62 1370,76 1440,72 L1440,110 L0,110 Z"
          fill="#3A0F34"
          fillOpacity="0.92"
        />

        {/* Hand-drawn Kailasagiri primary pencil contour */}
        <motion.path
          d="M0,78 C120,54 210,36 330,48 C430,58 510,24 640,30 C770,36 860,64 980,44 C1090,26 1210,34 1320,50 C1375,58 1415,54 1440,58"
          fill="none"
          stroke="#DDE3E8"
          strokeOpacity="0.42"
          strokeWidth="1.6"
          strokeLinecap="round"
          filter="url(#vizag-footer-pencil)"
          initial={{ pathLength: 0, opacity: 0 }}
          whileInView={{ pathLength: 1, opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1.8, ease: 'easeOut' }}
        />

        {/* Secondary loose sketch over-stroke */}
        <motion.path
          d="M40,74 C140,52 225,40 335,51 C445,62 520,28 648,33 C765,38 855,61 982,42 C1095,25 1215,38 1328,53"
          fill="none"
          stroke="#EAAA00"
          strokeOpacity="0.32"
          strokeWidth="1"
          strokeDasharray="6 4"
          strokeLinecap="round"
          filter="url(#vizag-footer-pencil)"
          initial={{ pathLength: 0, opacity: 0 }}
          whileInView={{ pathLength: 1, opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 2.1, delay: 0.25, ease: 'easeOut' }}
        />

        {/* Dolphin's Nose foreground contour + subtle pencil hatching */}
        <motion.path
          d="M0,86 C160,74 280,60 410,70 C540,80 680,54 810,64 C940,74 1060,48 1185,56 C1290,62 1370,76 1440,72"
          fill="none"
          stroke="#DDE3E8"
          strokeOpacity="0.55"
          strokeWidth="1.4"
          strokeLinecap="round"
          filter="url(#vizag-footer-pencil)"
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1.5, delay: 0.15, ease: 'easeOut' }}
        />

        {/* Hand-sketched lighthouse tower on Dolphin's Nose */}
        <motion.path
          d="M1182,55 L1184,37 L1190,37 L1192,55 M1183,37 L1187,31 L1191,37"
          fill="none"
          stroke="#EAAA00"
          strokeOpacity="0.8"
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter="url(#vizag-footer-pencil)"
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.9, delay: 0.8 }}
        />
      </svg>

      {/* Lighthouse warm sketch pulse */}
      <motion.span
        className="absolute right-[17.5%] top-[28%] w-1.5 h-1.5 rounded-full bg-[#EAAA00]"
        animate={{ opacity: [0.3, 1, 0.3], scale: [0.85, 1.45, 0.85] }}
        transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        style={{ boxShadow: '0 0 12px 3px rgba(234,170,0,0.7)' }}
      />

      {/* Hand-sketched RK Beach wave ribbons */}
      <div className="absolute inset-x-0 bottom-0 h-7 overflow-hidden">
        <motion.div
          className="flex w-[200%] h-full"
          animate={{ x: ['0%', '-50%'] }}
          transition={{ duration: 22, repeat: Infinity, ease: 'linear' }}
        >
          {[0, 1].map((idx) => (
            <svg
              key={idx}
              viewBox="0 0 1440 40"
              preserveAspectRatio="none"
              className="w-1/2 h-full shrink-0"
            >
              <path
                d="M0,18 C120,7 240,29 360,18 C480,7 600,29 720,18 C840,7 960,29 1080,18 C1200,7 1320,29 1440,18 L1440,40 L0,40 Z"
                fill="#3A0F34"
              />
              <path
                d="M0,18 C120,7 240,29 360,18 C480,7 600,29 720,18 C840,7 960,29 1080,18 C1200,7 1320,29 1440,18"
                fill="none"
                stroke="#0EA5E9"
                strokeOpacity="0.45"
                strokeWidth="1.4"
                strokeDasharray="10 3 4 3"
                strokeLinecap="round"
              />
              <path
                d="M0,23 C150,15 300,31 450,23 C600,15 750,31 900,23 C1050,15 1200,31 1440,23"
                fill="none"
                stroke="#EAAA00"
                strokeOpacity="0.38"
                strokeWidth="1"
                strokeLinecap="round"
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
 * Delicate pencil-sketched Eastern Ghats ridge + drifting coastal wave stroke.
 */
export const VizagHeroHorizon: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div
      className={`relative w-full h-9 sm:h-11 overflow-hidden pointer-events-none select-none opacity-55 ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1200 60"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full"
      >
        <defs>
          <linearGradient id="vizagHeroHillFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3A0F34" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#3A0F34" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <path
          d="M0,44 C150,20 280,14 420,30 C560,46 680,10 830,24 C970,38 1090,18 1200,32 L1200,60 L0,60 Z"
          fill="url(#vizagHeroHillFill)"
        />
        <motion.path
          d="M0,44 C150,20 280,14 420,30 C560,46 680,10 830,24 C970,38 1090,18 1200,32"
          fill="none"
          stroke="#3A0F34"
          strokeOpacity="0.38"
          strokeWidth="1.6"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.4, ease: 'easeOut' }}
        />
      </svg>

      {/* Smooth drifting coastal wave ribbon */}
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
              d="M0,13 C150,5 300,21 450,13 C600,5 750,21 900,13 C1050,5 1125,19 1200,13"
              fill="none"
              stroke="#0EA5E9"
              strokeWidth="2"
              strokeOpacity="0.65"
              strokeLinecap="round"
            />
            <path
              d="M0,17 C180,11 320,22 500,16 C680,10 840,22 1020,16 C1110,13 1160,18 1200,16"
              fill="none"
              stroke="#EAAA00"
              strokeWidth="1.2"
              strokeOpacity="0.5"
              strokeLinecap="round"
            />
          </svg>
        ))}
      </motion.div>
    </div>
  );
};

/**
 * 3a. Tiny hand-sketched dual-stroke wave right next to Coastline Proximity.
 */
export const CoastlineWaveAccent: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <span
      className={`inline-flex items-center overflow-hidden w-8 h-3.5 align-middle ${className}`}
      aria-hidden="true"
    >
      <motion.svg
        viewBox="0 0 56 14"
        className="w-14 h-3.5 shrink-0"
        animate={{ x: [0, -28] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
      >
        <path
          d="M0,6.5 Q7,1.5 14,6.5 T28,6.5 T42,6.5 T56,6.5"
          fill="none"
          stroke="#0EA5E9"
          strokeWidth="1.5"
          strokeDasharray="8 2"
          strokeLinecap="round"
        />
        <path
          d="M0,10.5 Q7,6.5 14,10.5 T28,10.5 T42,10.5 T56,10.5"
          fill="none"
          stroke="#3A0F34"
          strokeOpacity="0.45"
          strokeWidth="1"
          strokeLinecap="round"
        />
      </motion.svg>
    </span>
  );
};

/**
 * 3b. Delicate pencil-drawn coastal wave & gold ink crest divider in StartupDetailCard.
 */
export const StartupCardCoastDivider: React.FC = () => {
  return (
    <div
      className="relative w-full h-4 overflow-hidden bg-[#3A0F34] pointer-events-none select-none shrink-0"
      aria-hidden="true"
    >
      <motion.div
        className="flex w-[200%] h-full"
        animate={{ x: ['0%', '-50%'] }}
        transition={{ duration: 15, repeat: Infinity, ease: 'linear' }}
      >
        {[0, 1].map((idx) => (
          <svg
            key={idx}
            viewBox="0 0 600 18"
            preserveAspectRatio="none"
            className="w-1/2 h-full shrink-0"
          >
            <path
              d="M0,9 C75,2 150,15 225,9 C300,2 375,15 450,9 C525,2 562,13 600,9 L600,18 L0,18 Z"
              fill="#F2F5F7"
            />
            <path
              d="M0,9 C75,2 150,15 225,9 C300,2 375,15 450,9 C525,2 562,13 600,9"
              fill="none"
              stroke="#EAAA00"
              strokeWidth="1.4"
              strokeDasharray="10 3 4 3"
              strokeLinecap="round"
            />
            <path
              d="M0,12 C75,6 150,16 225,12 C300,6 375,16 450,12 C525,6 562,15 600,12"
              fill="none"
              stroke="#3A0F34"
              strokeOpacity="0.28"
              strokeWidth="0.9"
              strokeLinecap="round"
            />
          </svg>
        ))}
      </motion.div>
    </div>
  );
};

/**
 * 4. Submit Success Screen Celebration:
 * Cheerful hand-sketched postcard of sunrise over Kailasagiri hills & RK Beach waves.
 */
export const VizagSubmitCelebration: React.FC = () => {
  return (
    <div
      className="relative mx-auto w-full max-w-[240px] h-28 sm:h-32 rounded-2xl overflow-hidden bg-[#FBF9F5] border-2 border-[#3A0F34]/20 shadow-inner select-none"
      aria-hidden="true"
    >
      {/* Subtle sketchbook paper grid */}
      <div
        className="absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            'radial-gradient(#3A0F34 0.75px, transparent 0.75px)',
          backgroundSize: '10px 10px',
        }}
      />

      <svg
        viewBox="0 0 240 120"
        className="relative z-10 w-full h-full"
      >
        <PencilFilterDefs id="vizag-celebrate-pencil" />

        {/* Hand-sketched rising sun */}
        <motion.circle
          cx="120"
          cy="56"
          r="20"
          fill="#FEF08A"
          fillOpacity="0.7"
          stroke="#EAAA00"
          strokeWidth="2"
          strokeDasharray="6 2"
          filter="url(#vizag-celebrate-pencil)"
          initial={{ cy: 76, opacity: 0, scale: 0.7 }}
          animate={{ cy: 56, opacity: 1, scale: 1 }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
        />

        {/* Pencil-drawn sunbeams */}
        {[
          'M120,28 L120,18',
          'M98,35 L91,27',
          'M142,35 L149,27',
          'M86,52 L76,49',
          'M154,52 L164,49',
        ].map((d, i) => (
          <motion.path
            key={i}
            d={d}
            stroke="#EAAA00"
            strokeWidth="1.6"
            strokeLinecap="round"
            filter="url(#vizag-celebrate-pencil)"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: [0.4, 1, 0.4] }}
            transition={{
              pathLength: { duration: 0.6, delay: 0.4 + i * 0.08 },
              opacity: { duration: 2.6, delay: 0.8 + i * 0.15, repeat: Infinity },
            }}
          />
        ))}

        {/* Sketchy Kailasagiri hills */}
        <path
          d="M0,92 C35,68 68,62 102,76 C132,88 164,58 198,70 C218,77 230,80 240,78 L240,120 L0,120 Z"
          fill="#3A0F34"
          fillOpacity="0.12"
        />
        <motion.path
          d="M0,92 C35,68 68,62 102,76 C132,88 164,58 198,70 C218,77 230,80 240,78"
          fill="none"
          stroke="#3A0F34"
          strokeWidth="2"
          strokeLinecap="round"
          filter="url(#vizag-celebrate-pencil)"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.1, ease: 'easeOut' }}
        />

        {/* Pencil cross-hatching lines on the hills */}
        <motion.path
          d="M48,74 L42,86 M58,72 L52,86 M68,73 L62,86 M174,68 L168,82 M184,70 L178,83 M194,73 L188,85"
          stroke="#3A0F34"
          strokeOpacity="0.32"
          strokeWidth="1"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.8, delay: 0.6 }}
        />

        {/* Little sketched seagulls */}
        <motion.path
          d="M48,30 Q53,25 58,30 Q63,25 68,30"
          fill="none"
          stroke="#3A0F34"
          strokeOpacity="0.6"
          strokeWidth="1.3"
          strokeLinecap="round"
          animate={{ y: [0, -3, 0] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.path
          d="M172,24 Q176,20 180,24 Q184,20 188,24"
          fill="none"
          stroke="#3A0F34"
          strokeOpacity="0.5"
          strokeWidth="1.2"
          strokeLinecap="round"
          animate={{ y: [0, -2.5, 0] }}
          transition={{ duration: 2.6, delay: 0.4, repeat: Infinity, ease: 'easeInOut' }}
        />
      </svg>

      {/* Animated sketched RK Beach wave strokes */}
      <div className="absolute inset-x-0 bottom-0 h-8 overflow-hidden pointer-events-none">
        <motion.div
          className="flex w-[200%] h-full"
          animate={{ x: ['0%', '-50%'] }}
          transition={{ duration: 7, repeat: Infinity, ease: 'linear' }}
        >
          {[0, 1].map((idx) => (
            <svg
              key={idx}
              viewBox="0 0 240 32"
              preserveAspectRatio="none"
              className="w-1/2 h-full shrink-0"
            >
              <path
                d="M0,12 C30,4 60,20 90,12 C120,4 150,20 180,12 C210,4 225,16 240,12 L240,32 L0,32 Z"
                fill="#0EA5E9"
                fillOpacity="0.18"
              />
              <path
                d="M0,12 C30,4 60,20 90,12 C120,4 150,20 180,12 C210,4 225,16 240,12"
                fill="none"
                stroke="#0284C7"
                strokeWidth="1.8"
                strokeDasharray="10 3"
                strokeLinecap="round"
              />
              <path
                d="M0,20 C35,27 70,13 105,20 C140,27 175,13 210,20 C225,23 232,20 240,20"
                fill="none"
                stroke="#0EA5E9"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
          ))}
        </motion.div>
      </div>
    </div>
  );
};
