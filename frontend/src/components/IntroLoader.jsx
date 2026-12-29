import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import LogoIcon from './LogoIcon';

/**
 * To adjust the total intro duration, change DURATION_SCALE below
 * (1.0 = ~2.2 seconds, 0.75 = faster ~1.65s, 1.3 = slower ~2.85s).
 */
const DURATION_SCALE = 1.0;

const T = (seconds) => seconds * DURATION_SCALE;

export default function IntroLoader({ targetRef, onReveal, onComplete }) {
  // Choose 80px on mobile (< 768px), 112px on tablet/desktop
  const [startSize] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 80 : 112
  );
  const [phase, setPhase] = useState('enter'); // 'enter' | 'snap' | 'hold' | 'fly'
  const [flight, setFlight] = useState({ x: 0, y: 0, scale: 36 / startSize });

  useEffect(() => {
    // Lock page scrolling while intro plays, then always restore on cleanup
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    const timers = [
      // 0.50s: clapper stick opens & snaps shut + shockwave + micro shake
      setTimeout(() => setPhase('snap'), T(500)),
      // 0.90s: short hold with glow pulse
      setTimeout(() => setPhase('hold'), T(900)),
      // 1.30s: measure exact header logo rect and launch shared-element flight
      setTimeout(() => {
        const el = targetRef?.current;
        if (el) {
          const rect = el.getBoundingClientRect();
          const targetCenterX = rect.left + rect.width / 2;
          const targetCenterY = rect.top + rect.height / 2;
          setFlight({
            x: targetCenterX - window.innerWidth / 2,
            y: targetCenterY - window.innerHeight / 2,
            scale: rect.width / startSize,
          });
        }
        setPhase('fly');
        onReveal?.();
      }, T(1300)),
      // 2.15s: logo has landed seamlessly on top of the header logo slot
      setTimeout(() => {
        onComplete?.();
      }, T(2150)),
    ];

    return () => {
      timers.forEach(clearTimeout);
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isFlying = phase === 'fly';
  const isSnapping = phase === 'snap';
  const isHolding = phase === 'hold';

  return (
    <motion.div
      aria-hidden="true"
      className={`fixed inset-0 z-[100] select-none ${isFlying ? 'pointer-events-none' : ''}`}
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
    >
      {/* Fading backdrop (deep navy + faint violet glow + subtle grain) */}
      <motion.div
        className="absolute inset-0 bg-[#070814]"
        initial={{ opacity: 1 }}
        animate={{ opacity: isFlying ? 0 : 1 }}
        transition={{ duration: T(0.62), ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Faint radial violet-magenta glow */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(50% 45% at 50% 50%, rgba(139, 92, 246, 0.24) 0%, rgba(236, 72, 153, 0.08) 45%, transparent 72%)',
          }}
        />
        {/* Subtle static film grain (desktop/tablet only for crisp mobile 60fps) */}
        <div
          className="hidden h-full w-full opacity-[0.04] md:block"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
          }}
        />
      </motion.div>

      {/* Center stage for shockwave ring & glow pulse (with subtle micro shake on snap) */}
      <motion.div
        className="pointer-events-none fixed inset-0 flex items-center justify-center"
        animate={
          isSnapping
            ? {
                x: [0, -4, 4, -2, 2, 0],
                y: [0, 2, -2, 1, -1, 0],
              }
            : { x: 0, y: 0 }
        }
        transition={{ duration: T(0.28), delay: T(0.18), ease: 'easeOut' }}
      >
        {/* Expanding shockwave light ring on clapper snap */}
        <motion.div
          className="absolute rounded-full border-2 border-violet-300/80"
          style={{ width: startSize, height: startSize }}
          initial={{ scale: 0.9, opacity: 0 }}
          animate={
            isSnapping || isHolding
              ? { scale: [0.9, 2.85], opacity: [0, 0.75, 0] }
              : { scale: 0.9, opacity: 0 }
          }
          transition={{ duration: T(0.55), delay: T(0.16), ease: [0.16, 1, 0.3, 1] }}
        />

        {/* Soft radial glow pulse behind the logo (GPU transform + opacity only) */}
        <motion.div
          className="absolute rounded-full"
          style={{
            width: startSize * 2.2,
            height: startSize * 2.2,
            background:
              'radial-gradient(circle, rgba(168,85,247,0.5) 0%, rgba(236,72,153,0.28) 40%, transparent 70%)',
          }}
          initial={{ scale: 0.4, opacity: 0 }}
          animate={
            isFlying
              ? { scale: 0.5, opacity: 0 }
              : isHolding
              ? { scale: [1, 1.18, 1.05], opacity: [0.7, 0.95, 0.75] }
              : { scale: 1, opacity: 0.65 }
          }
          transition={{
            duration: isFlying ? T(0.45) : isHolding ? T(0.4) : T(0.5),
            ease: [0.22, 1, 0.36, 1],
          }}
        />
      </motion.div>

      {/* Flying shared-element logo positioned mathematically at viewport center */}
      <motion.div
        style={{
          position: 'fixed',
          left: '50%',
          top: '50%',
          width: startSize,
          height: startSize,
          marginLeft: -startSize / 2,
          marginTop: -startSize / 2,
          perspective: 900,
          transformOrigin: 'center center',
        }}
        initial={{ x: 0, y: 0, scale: 0.35, opacity: 0 }}
        animate={
          isFlying
            ? { x: flight.x, y: flight.y, scale: flight.scale, opacity: 1 }
            : isSnapping
            ? {
                x: [0, -3, 3, -1.5, 1.5, 0],
                y: [0, 2, -2, 1, 0, 0],
                scale: [1, 1.04, 0.98, 1],
                opacity: 1,
              }
            : { x: 0, y: 0, scale: 1, opacity: 1 }
        }
        transition={
          isFlying
            ? { duration: T(0.8), ease: [0.65, 0, 0.35, 1] }
            : isSnapping
            ? { duration: T(0.32), delay: T(0.14), ease: 'easeOut' }
            : { duration: T(0.5), ease: [0.22, 1, 0.36, 1] }
        }
      >
        {/* Full 3D Y-axis flip with subtle X tilt */}
        <motion.div
          className="h-full w-full"
          style={{ transformStyle: 'preserve-3d' }}
          initial={{ rotateY: 0, rotateX: 12 }}
          animate={{ rotateY: 360, rotateX: 0 }}
          transition={{ duration: T(0.52), ease: [0.22, 1, 0.36, 1] }}
        >
          <LogoIcon
            className="h-full w-full"
            iconClassName="h-[56%] w-[56%]"
            showSheen
            sheenDelay={T(0.12)}
            sheenDuration={T(0.45)}
            clapAnimate={
              isSnapping || isHolding || isFlying
                ? { rotate: [0, -32, 0] }
                : { rotate: 0 }
            }
            clapTransition={
              isSnapping
                ? { duration: T(0.34), times: [0, 0.48, 1], ease: [0.4, 0, 0.2, 1] }
                : { duration: 0.1 }
            }
          />
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
