import { History, RotateCcw, Trash2 } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { SENTIMENT_STYLES } from '../data/examples';

export default function HistoryPanel({ history, onSelect, onClear }) {
  return (
    <div className="glass-card p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-violet-500 dark:text-violet-300" />
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Recent Analyses
          </h3>
          <span className="rounded-full bg-slate-200/70 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-white/10 dark:text-slate-300">
            {history.length}/10
          </span>
        </div>

        {history.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-medium text-slate-500 transition hover:bg-red-500/10 hover:text-red-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400 sm:min-h-[36px] sm:text-xs dark:text-slate-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <p className="mt-5 rounded-xl border border-dashed border-slate-300/70 px-4 py-6 text-center text-sm text-slate-500 dark:border-white/10 dark:text-slate-400">
          Your last 10 analyzed reviews will appear here (saved locally in your browser).
        </p>
      ) : (
        <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <AnimatePresence initial={false}>
            {history.map((item) => {
              const style = SENTIMENT_STYLES[item.sentiment] || SENTIMENT_STYLES.Neutral;
              return (
                <motion.li
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.2 }}
                  className="min-w-0"
                >
                  <button
                    type="button"
                    onClick={() => onSelect(item)}
                    className="group flex min-h-[44px] w-full flex-col gap-2 rounded-xl border border-slate-200/80 bg-white/60 p-3.5 text-left transition hover:border-violet-400/50 hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-white/10 dark:bg-cinema-950/40 dark:hover:border-violet-400/40 dark:hover:bg-cinema-900/80"
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${style.badgeClass}`}
                      >
                        <span aria-hidden="true">{style.emoji}</span>
                        {item.sentiment}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                        {Math.round(item.confidence * 100)}%
                        <RotateCcw className="h-3 w-3 opacity-0 transition group-hover:opacity-100" />
                      </span>
                    </div>
                    <p className="line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {item.text}
                    </p>
                  </button>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
    </div>
  );
}
