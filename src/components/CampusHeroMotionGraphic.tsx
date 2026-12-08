import { motion } from 'motion/react';

/**
 * Subtle architectural vector motion graphic layered behind the hero spotlight.
 * Uses GPU-composited transforms and low-opacity vector linework so foreground
 * typography and campus photography remain crisp and legible.
 */
export function CampusHeroMotionGraphic() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      <svg
        className="absolute -right-24 -top-24 w-[540px] h-[540px]"
        viewBox="0 0 400 400"
        fill="none"
      >
        <motion.g
          animate={{ rotate: 360 }}
          transition={{ duration: 80, repeat: Infinity, ease: 'linear' }}
          style={{ originX: '200px', originY: '200px' }}
          className="text-sky-300/25"
        >
          <circle
            cx="200"
            cy="200"
            r="168"
            stroke="currentColor"
            strokeWidth="0.9"
            strokeDasharray="6 10"
          />
          <circle
            cx="200"
            cy="200"
            r="128"
            stroke="currentColor"
            strokeWidth="0.7"
            strokeDasharray="2 8"
          />
          <line
            x1="200"
            y1="18"
            x2="200"
            y2="46"
            stroke="currentColor"
            strokeWidth="1"
          />
          <line
            x1="200"
            y1="354"
            x2="200"
            y2="382"
            stroke="currentColor"
            strokeWidth="1"
          />
        </motion.g>

        <motion.g
          animate={{ rotate: -360 }}
          transition={{ duration: 55, repeat: Infinity, ease: 'linear' }}
          style={{ originX: '200px', originY: '200px' }}
          className="text-amber-300/25"
        >
          <circle
            cx="200"
            cy="200"
            r="92"
            stroke="currentColor"
            strokeWidth="0.85"
            strokeDasharray="18 14"
          />
          <path
            d="M200 94 L206 108 L194 108 Z"
            fill="currentColor"
            opacity="0.55"
          />
        </motion.g>
      </svg>

      {/* Subtle sweeping multi-tone light sheen across the top hairline */}
      <motion.div
        animate={{ x: ['-30%', '130%'] }}
        transition={{
          duration: 9,
          repeat: Infinity,
          repeatDelay: 4,
          ease: [0.16, 1, 0.3, 1],
        }}
        className="absolute top-0 left-0 h-0.5 w-1/3 bg-gradient-to-r from-transparent via-sky-300/75 to-amber-300/65"
      />
    </div>
  );
}
