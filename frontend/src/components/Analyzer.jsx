import { useState } from 'react';
import { motion } from 'framer-motion';
import { Eraser, Loader2, Sparkles, Wand2 } from 'lucide-react';
import { predictSentiment } from '../api/sentiment';
import { EXAMPLE_REVIEWS } from '../data/examples';
import { useToast } from './Toast';
import ResultCard from './ResultCard';
import HistoryPanel from './HistoryPanel';

const MAX_CHARS = 10000;

export default function Analyzer({ history, onAddHistory, onClearHistory, health }) {
  const [text, setText] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const pushToast = useToast();

  const charCount = text.length;
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  const runAnalysis = async (reviewText = text) => {
    const trimmed = reviewText.trim();
    if (!trimmed) {
      setError('Please enter a movie review before clicking Analyze.');
      pushToast('Enter a movie review first.', 'error');
      return;
    }
    if (trimmed.length > MAX_CHARS) {
      setError(`Review is too long (${trimmed.length.toLocaleString()} chars). Max is ${MAX_CHARS.toLocaleString()}.`);
      pushToast('Review exceeds the 10,000 character limit.', 'error');
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const data = await predictSentiment(trimmed);
      const enriched = { ...data, text: trimmed };
      setResult(enriched);
      onAddHistory({
        id: `${Date.now()}`,
        text: trimmed,
        sentiment: data.sentiment,
        confidence: data.confidence,
        probabilities: data.probabilities,
        word_highlights: data.word_highlights,
        processing_ms: data.processing_ms,
        word_count: data.word_count,
        timestamp: new Date().toISOString(),
      });
      pushToast(`Detected ${data.sentiment} (${Math.round(data.confidence * 100)}% confidence)`, 'success');
    } catch (err) {
      setResult(null);
      setError(err.message);
      pushToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      runAnalysis();
    }
  };

  const handleExample = (example) => {
    setText(example.text);
    setError(null);
    pushToast(`Loaded "${example.label}" example`, 'info');
  };

  const handleSelectHistory = (item) => {
    setText(item.text);
    setResult(item);
    setError(null);
    document.getElementById('analyzer')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section id="analyzer" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.45 }}
        className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
      >
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-violet-600 dark:text-violet-400">
            <Wand2 className="h-3.5 w-3.5" />
            Live Sentiment Analyzer
          </span>
          <h2 className="mt-2 font-display text-[clamp(1.75rem,6vw,2.5rem)] font-bold leading-tight tracking-tight text-slate-900 dark:text-white">
            Decode any review in real time
          </h2>
        </div>
        <p className="hidden max-w-md text-sm text-slate-600 md:block dark:text-slate-400">
          Press <kbd className="rounded border border-slate-300 px-1.5 py-0.5 text-[11px] font-medium dark:border-white/20">Ctrl</kbd> + <kbd className="rounded border border-slate-300 px-1.5 py-0.5 text-[11px] font-medium dark:border-white/20">Enter</kbd> to analyze instantly.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Input card */}
        <div className="glass-card min-w-0 p-4 sm:p-6 lg:col-span-6">
          <label
            htmlFor="review-input"
            className="block font-display text-sm font-semibold text-slate-900 dark:text-white"
          >
            Movie Review
          </label>

          {/* Example chips */}
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Example reviews">
            {EXAMPLE_REVIEWS.map((ex) => {
              const toneClass =
                ex.tone === 'positive'
                  ? 'border-violet-500/30 text-violet-700 hover:bg-violet-500/15 dark:text-violet-300'
                  : ex.tone === 'negative'
                  ? 'border-orange-500/30 text-orange-700 hover:bg-orange-500/15 dark:text-orange-300'
                  : 'border-slate-400/40 text-slate-700 hover:bg-slate-500/15 dark:text-slate-300';
              return (
                <button
                  key={ex.label}
                  type="button"
                  onClick={() => handleExample(ex)}
                  className={`inline-flex min-h-[44px] items-center rounded-full border bg-transparent px-3.5 text-xs font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 sm:min-h-[34px] sm:px-3 ${toneClass}`}
                >
                  {ex.label}
                </button>
              );
            })}
          </div>

          <textarea
            id="review-input"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (error) setError(null);
            }}
            onKeyDown={handleKeyDown}
            rows={8}
            placeholder="Paste or write a movie review here… e.g., 'The cinematography was mesmerizing and the story hit every emotional beat.'"
            aria-describedby="char-counter"
            className="mt-4 w-full resize-y rounded-xl border border-slate-300/80 bg-white/80 p-4 text-base leading-relaxed text-slate-900 placeholder:text-slate-400 transition focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/30 dark:border-white/10 dark:bg-cinema-950/60 dark:text-slate-100 dark:placeholder:text-slate-500"
          />

          <div
            id="char-counter"
            className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400"
          >
            <span>
              <strong className={charCount > MAX_CHARS ? 'text-red-500' : ''}>
                {charCount.toLocaleString()}
              </strong>{' '}
              / {MAX_CHARS.toLocaleString()} characters • {wordCount} words
            </span>
            {health.status === 'offline' && (
              <span className="font-medium text-orange-600 dark:text-orange-400">
                Backend offline — start Flask on port 5000
              </span>
            )}
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() => runAnalysis()}
              disabled={loading}
              className="gradient-btn inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-6 py-3 text-base font-semibold text-white shadow-glow-brand disabled:cursor-not-allowed disabled:opacity-65 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 sm:w-auto sm:text-sm"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Analyzing…</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Analyze Review</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setText('');
                setResult(null);
                setError(null);
              }}
              disabled={!text && !result && !error}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-xl border border-slate-300/80 px-4 py-3 text-base font-medium text-slate-600 transition hover:bg-slate-200/60 disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 sm:w-auto sm:text-sm dark:border-white/15 dark:text-slate-300 dark:hover:bg-white/5"
            >
              <Eraser className="h-4 w-4" />
              Clear
            </button>
          </div>
        </div>

        {/* Result card */}
        <div className="min-w-0 lg:col-span-6">
          <ResultCard
            result={result}
            loading={loading}
            error={error}
            onRetry={() => runAnalysis()}
          />
        </div>

        {/* History spans full bento row */}
        <div className="lg:col-span-12">
          <HistoryPanel
            history={history}
            onSelect={handleSelectHistory}
            onClear={() => {
              onClearHistory();
              pushToast('History cleared.', 'info');
            }}
          />
        </div>
      </div>
    </section>
  );
}
