import { motion } from 'framer-motion';
import { Clock, Sparkles } from 'lucide-react';
import ConfidenceGauge from './ConfidenceGauge';
import { SENTIMENT_STYLES } from '../data/examples';

function HighlightedReview({ text, highlights }) {
  if (!highlights?.length) return null;

  const weightMap = new Map();
  highlights.forEach((h) => {
    const token = h.word.toLowerCase();
    // Map single-word terms and individual tokens of bigrams for inline preview
    if (!token.includes(' ')) {
      weightMap.set(token, h);
    } else {
      token.split(/\s+/).forEach((part) => {
        if (!weightMap.has(part) || Math.abs(h.normalized) > Math.abs(weightMap.get(part).normalized)) {
          weightMap.set(part, h);
        }
      });
    }
  });

  const parts = text.split(/([A-Za-z0-9']+)/g);
  return (
    <div className="mt-4 break-words rounded-xl border border-slate-200/70 bg-slate-100/70 p-3.5 text-base leading-relaxed text-slate-700 sm:text-sm dark:border-white/10 dark:bg-cinema-950/60 dark:text-slate-200">
      {parts.map((part, idx) => {
        const match = weightMap.get(part.toLowerCase());
        if (!match) return <span key={idx}>{part}</span>;
        const strength = Math.min(1, Math.max(0.25, Math.abs(match.normalized)));
        const bg =
          match.direction === 'positive'
            ? `rgba(168, 85, 247, ${0.14 + strength * 0.28})`
            : `rgba(249, 115, 22, ${0.14 + strength * 0.28})`;
        const border =
          match.direction === 'positive'
            ? '1px solid rgba(192, 132, 252, 0.45)'
            : '1px solid rgba(251, 146, 60, 0.45)';
        return (
          <mark
            key={idx}
            title={`SVM contribution: ${match.impact > 0 ? '+' : ''}${match.impact.toFixed(4)} (${match.word})`}
            style={{ backgroundColor: bg, border }}
            className="mx-0.5 rounded-md px-1 py-0.5 text-slate-900 dark:text-white"
          >
            {part}
          </mark>
        );
      })}
    </div>
  );
}

export default function ResultCard({ result, loading, error, onRetry }) {
  if (loading) {
    return (
      <div className="glass-card flex h-full min-h-[340px] flex-col items-center justify-center p-6">
        <div className="h-36 w-36 animate-pulse rounded-full bg-slate-200 dark:bg-white/10" />
        <div className="mt-6 h-5 w-40 animate-pulse rounded-lg bg-slate-200 dark:bg-white/10" />
        <div className="mt-3 h-3.5 w-60 animate-pulse rounded-lg bg-slate-200 dark:bg-white/5" />
        <div className="mt-6 grid w-full grid-cols-2 gap-3">
          <div className="h-10 animate-pulse rounded-xl bg-slate-200 dark:bg-white/5" />
          <div className="h-10 animate-pulse rounded-xl bg-slate-200 dark:bg-white/5" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass-card flex h-full min-h-[340px] flex-col items-center justify-center border-orange-500/35 p-8 text-center">
        <span className="text-4xl" aria-hidden="true">
          ⚠️
        </span>
        <h3 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
          Couldn’t analyze that review
        </h3>
        <p className="mt-2 max-w-sm text-sm text-slate-600 dark:text-slate-300">{error}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-5 inline-flex min-h-[44px] items-center rounded-full border border-orange-500/40 bg-orange-500/10 px-6 text-sm font-semibold text-orange-700 transition hover:bg-orange-500/20 dark:text-orange-300"
          >
            Try Again
          </button>
        )}
      </div>
    );
  }

  if (!result) {
    return (
      <div className="glass-card flex h-full min-h-[340px] flex-col items-center justify-center border-dashed p-8 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-500 dark:text-violet-300">
          <Sparkles className="h-8 w-8" />
        </div>
        <h3 className="mt-5 font-display text-lg font-semibold text-slate-900 dark:text-white">
          Awaiting your review
        </h3>
        <p className="mt-2 max-w-xs text-sm text-slate-500 dark:text-slate-400">
          Type a review or pick an example chip, then hit <strong className="text-slate-700 dark:text-slate-200">Analyze</strong> to reveal sentiment, confidence, and word impact.
        </p>
      </div>
    );
  }

  const style = SENTIMENT_STYLES[result.sentiment] || SENTIMENT_STYLES.Neutral;
  const posPct = Math.round((result.probabilities?.positive ?? 0.5) * 100);
  const negPct = Math.round((result.probabilities?.negative ?? 0.5) * 100);

  return (
    <motion.div
      key={`${result.sentiment}-${result.confidence}-${result.processing_ms}`}
      initial={{ opacity: 0, y: 12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className={`glass-card relative min-w-0 overflow-hidden p-4 sm:p-6 lg:p-7 ${style.ring} ${style.glow}`}
    >
      <div className="flex flex-col items-center text-center sm:flex-row sm:items-start sm:gap-6 sm:text-left">
        <div className="w-32 shrink-0 sm:w-[146px]">
          <ConfidenceGauge value={result.confidence} sentiment={result.sentiment} size={146} />
        </div>

        <div className="mt-4 flex-1 sm:mt-1">
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-white/70 px-3 py-1 text-xs font-medium text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
            <span aria-hidden="true">{style.emoji}</span>
            <span>{style.headline}</span>
          </div>

          <h3
            className={`mt-2.5 bg-gradient-to-r font-display text-3xl font-extrabold tracking-tight sm:text-4xl ${style.gradientText} bg-clip-text text-transparent`}
          >
            {result.sentiment}
          </h3>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-xs text-slate-500 sm:justify-start dark:text-slate-400">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {result.processing_ms} ms
            </span>
            <span>•</span>
            <span>{result.word_count} words</span>
          </div>

          {/* Probability split bar */}
          <div className="mt-5">
            <div className="mb-1.5 flex justify-between text-xs font-medium">
              <span className="text-violet-600 dark:text-violet-300">Positive {posPct}%</span>
              <span className="text-orange-600 dark:text-orange-300">Negative {negPct}%</span>
            </div>
            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${posPct}%` }}
                transition={{ duration: 0.65, ease: 'easeOut' }}
                className="bg-gradient-to-r from-violet-500 to-pink-500"
              />
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${negPct}%` }}
                transition={{ duration: 0.65, ease: 'easeOut' }}
                className="bg-gradient-to-r from-red-500 to-orange-400"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Exact word-influence highlights */}
      {result.word_highlights?.length > 0 && (
        <div className="mt-6 border-t border-slate-200/70 pt-5 dark:border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Words Driving This Prediction
            </h4>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              <span className="mr-2 inline-block h-2 w-2 rounded-full bg-violet-400" />
              Positive
              <span className="ml-3 mr-2 inline-block h-2 w-2 rounded-full bg-orange-400" />
              Negative
            </span>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {result.word_highlights.slice(0, 10).map((item) => (
              <span
                key={item.word}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
                  item.direction === 'positive'
                    ? 'border-violet-500/35 bg-violet-500/10 text-violet-700 dark:text-violet-200'
                    : 'border-orange-500/35 bg-orange-500/10 text-orange-700 dark:text-orange-200'
                }`}
              >
                <span>{item.word}</span>
                <span className="opacity-70">
                  {item.impact > 0 ? '+' : ''}
                  {item.impact.toFixed(2)}
                </span>
              </span>
            ))}
          </div>

          {result.text && <HighlightedReview text={result.text} highlights={result.word_highlights} />}
        </div>
      )}
    </motion.div>
  );
}
