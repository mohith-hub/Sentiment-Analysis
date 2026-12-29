import { useEffect, useId, useState } from 'react';
import { motion } from 'framer-motion';
import { SENTIMENT_STYLES } from '../data/examples';

export default function ConfidenceGauge({ value = 0, sentiment = 'Neutral', size = 152 }) {
  const gradId = useId();
  const style = SENTIMENT_STYLES[sentiment] || SENTIMENT_STYLES.Neutral;
  const strokeWidth = 11;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(1, value));
  const targetPct = Math.round(clamped * 100);
  const [displayPct, setDisplayPct] = useState(0);

  useEffect(() => {
    let frame;
    const start = performance.now();
    const duration = 700;
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayPct(Math.round(eased * targetPct));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [targetPct]);

  return (
    <div
      className="relative inline-flex aspect-square w-full items-center justify-center"
      style={{ maxWidth: size }}
      role="meter"
      aria-label="Prediction confidence"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={targetPct}
    >
      <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full -rotate-90">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={style.strokeStart} />
            <stop offset="100%" stopColor={style.strokeEnd} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-slate-200 dark:text-white/10"
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference * (1 - clamped) }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-display text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          {displayPct}%
        </span>
        <span className="text-[11px] font-medium uppercase tracking-widest text-slate-500 dark:text-slate-400">
          Confidence
        </span>
      </div>
    </div>
  );
}
