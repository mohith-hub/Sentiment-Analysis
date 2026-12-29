import { forwardRef } from 'react';
import { motion } from 'framer-motion';

/**
 * Shared CineSense clapperboard logo icon (purple-to-pink rounded square).
 * Used identically by both <Navbar /> and <IntroLoader /> so the flying intro
 * transition lands seamlessly on the header icon with zero flicker or shift.
 */
const LogoIcon = forwardRef(function LogoIcon(
  {
    className = 'h-9 w-9',
    iconClassName = 'h-[56%] w-[56%]',
    clapAnimate = null,
    clapTransition = null,
    showSheen = false,
    sheenDelay = 0.08,
    sheenDuration = 0.55,
    roundedClass = 'rounded-[33.333%]',
    style,
  },
  ref
) {
  return (
    <span
      ref={ref}
      style={style}
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-gradient-to-br from-violet-600 to-pink-500 text-white shadow-glow-brand ${roundedClass} ${className}`}
    >
      {/* Diagonal glossy light reflection sweep (transform + opacity only) */}
      {showSheen && (
        <motion.span
          aria-hidden="true"
          initial={{ x: '-160%', skewX: -24, opacity: 0 }}
          animate={{ x: '260%', skewX: -24, opacity: [0, 0.85, 0] }}
          transition={{
            delay: sheenDelay,
            duration: sheenDuration,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="pointer-events-none absolute -inset-y-4 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/75 to-transparent"
        />
      )}

      {/* Clapperboard SVG with independently animatable top stick */}
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={`relative z-10 ${iconClassName}`}
      >
        {/* Bottom slate body */}
        <path d="M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-8Z" />
        {/* Hinged top clapper stick */}
        <motion.g
          style={{ transformBox: 'view-box', transformOrigin: '3px 11px' }}
          initial={clapAnimate ? { rotate: 0 } : false}
          animate={clapAnimate || undefined}
          transition={clapTransition || undefined}
        >
          <path d="M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3Z" />
          <path d="m6.2 5.3 3.1 3.9" />
          <path d="m12.4 3.4 3.1 4" />
        </motion.g>
      </svg>
    </span>
  );
});

export default LogoIcon;
