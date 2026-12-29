import { motion } from 'framer-motion';
import {
  Award,
  Calendar,
  Clapperboard,
  Clock,
  ExternalLink,
  Film,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
  Sparkles,
  Star,
  ThumbsDown,
  ThumbsUp,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { SENTIMENT_STYLES } from '../data/examples';

const FAMILY_BADGE = {
  family: {
    icon: ShieldCheck,
    className:
      'border-emerald-500/35 bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
  },
  pg: {
    icon: ShieldCheck,
    className:
      'border-sky-500/35 bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300',
  },
  teen: {
    icon: ShieldAlert,
    className:
      'border-amber-500/35 bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  },
  mature: {
    icon: ShieldAlert,
    className:
      'border-red-500/35 bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-orange-300',
  },
  unknown: {
    icon: ShieldQuestion,
    className:
      'border-slate-400/35 bg-slate-100 text-slate-700 dark:bg-slate-500/15 dark:text-slate-300',
  },
};

export default function MovieSearchCard({ movie, loading, error, onClose }) {
  if (loading) {
    return (
      <div className="glass-card mx-auto mt-8 w-full max-w-5xl p-6 text-left sm:p-7">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
          <div className="h-80 animate-pulse rounded-2xl bg-slate-200 md:col-span-4 dark:bg-white/10" />
          <div className="space-y-4 md:col-span-8">
            <div className="h-8 w-2/3 animate-pulse rounded-lg bg-slate-200 dark:bg-white/10" />
            <div className="h-5 w-1/2 animate-pulse rounded-lg bg-slate-200 dark:bg-white/5" />
            <div className="grid grid-cols-2 gap-3 pt-2">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-20 animate-pulse rounded-xl bg-slate-200 dark:bg-white/5" />
              ))}
            </div>
            <div className="h-24 animate-pulse rounded-xl bg-slate-200 dark:bg-white/5" />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card mx-auto mt-8 flex w-full max-w-2xl items-start justify-between gap-4 border-orange-500/35 p-5 text-left"
      >
        <div>
          <p className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            Movie lookup failed
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{error}</p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close movie search error"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </motion.div>
    );
  }

  if (!movie) return null;

  const family = movie.family_info || {};
  const familyStyle = FAMILY_BADGE[family.level] || FAMILY_BADGE.unknown;
  const FamilyIcon = familyStyle.icon;

  const verdict = movie.watch_verdict || {};
  const verdictStyle =
    verdict.tone === 'positive'
      ? 'border-violet-500/40 bg-gradient-to-r from-violet-500/15 to-pink-500/15 text-violet-700 dark:text-violet-200'
      : verdict.tone === 'negative'
      ? 'border-orange-500/40 bg-gradient-to-r from-red-500/15 to-orange-500/15 text-red-700 dark:text-orange-200'
      : 'border-slate-400/35 bg-slate-500/10 text-slate-700 dark:text-slate-200';
  const VerdictIcon = verdict.tone === 'negative' ? ThumbsDown : ThumbsUp;

  const recSent = movie.reception_sentiment;
  const recStyle = recSent
    ? SENTIMENT_STYLES[recSent.sentiment] || SENTIMENT_STYLES.Neutral
    : null;

  const leadCast = movie.cast || [];
  const leadPair = leadCast.slice(0, 2);
  const moreCast = leadCast.slice(2);

  return (
    <motion.div
      key={movie.imdb_id || movie.title}
      initial={{ opacity: 0, y: 18, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="glass-card relative mx-auto mt-8 w-full max-w-5xl overflow-hidden border-violet-500/25 p-4 text-left shadow-glow-brand sm:p-6 lg:p-7"
    >
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close movie result"
          className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-slate-300/70 bg-white/85 text-slate-600 transition hover:text-slate-900 dark:border-white/15 dark:bg-cinema-900/85 dark:text-slate-300 dark:hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
        {/* Poster column */}
        <div className="min-w-0 md:col-span-5 lg:col-span-4">
          <div className="relative mx-auto max-w-[240px] overflow-hidden rounded-2xl border border-slate-200/70 bg-cinema-950/60 md:max-w-none dark:border-white/10">
            {movie.poster ? (
              <img
                src={movie.poster}
                alt={`${movie.title} movie poster`}
                loading="lazy"
                className="aspect-[2/3] w-full max-w-full object-cover md:aspect-auto md:max-h-[430px]"
              />
            ) : (
              <div className="flex aspect-[2/3] flex-col items-center justify-center text-slate-400">
                <Film className="h-12 w-12 opacity-40" />
                <span className="mt-2 text-xs">No poster available</span>
              </div>
            )}
            {family.certificate && (
              <span className="absolute left-3 top-3 rounded-lg border border-white/25 bg-black/75 px-2.5 py-1 text-xs font-bold tracking-wide text-white backdrop-blur">
                {family.certificate}
              </span>
            )}
          </div>

          {/* Ratings strip */}
          <div className="mx-auto mt-3 grid max-w-[320px] grid-cols-3 gap-2 text-center md:max-w-none">
            <div className="min-w-0 rounded-xl border border-slate-200/70 bg-white/70 px-1.5 py-2 dark:border-white/10 dark:bg-cinema-950/50">
              <p className="flex items-center justify-center gap-1 font-display text-sm font-bold text-amber-500">
                <Star className="h-3.5 w-3.5 fill-amber-400" />
                {movie.ratings?.imdb ?? '—'}
              </p>
              <p className="truncate text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                IMDb
              </p>
            </div>
            <div className="min-w-0 rounded-xl border border-slate-200/70 bg-white/70 px-1.5 py-2 dark:border-white/10 dark:bg-cinema-950/50">
              <p className="font-display text-sm font-bold text-rose-500 dark:text-pink-400">
                {movie.ratings?.rotten_tomatoes ?? '—'}
              </p>
              <p className="truncate text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                RT Score
              </p>
            </div>
            <div className="min-w-0 rounded-xl border border-slate-200/70 bg-white/70 px-1.5 py-2 dark:border-white/10 dark:bg-cinema-950/50">
              <p className="font-display text-sm font-bold text-violet-600 dark:text-violet-300">
                {movie.ratings?.metascore ?? '—'}
              </p>
              <p className="truncate text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Meta
              </p>
            </div>
          </div>
        </div>

        {/* Details column */}
        <div className="flex min-w-0 flex-col gap-4 md:col-span-7 lg:col-span-8">
          {/* Title & metadata */}
          <div className="md:pr-12">
            <h3 className="break-words font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              {movie.title}
            </h3>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
              {movie.year && (
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-violet-400" />
                  {movie.year}
                </span>
              )}
              {movie.runtime && (
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-violet-400" />
                  {movie.runtime}
                </span>
              )}
              {movie.language && <span>• {movie.language}</span>}
            </div>
            {movie.genres?.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {movie.genres.map((g) => (
                  <span
                    key={g}
                    className="rounded-full border border-slate-300/80 bg-white/60 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
                  >
                    {g}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Verdict + Family-Friendly row */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className={`rounded-xl border p-3.5 ${verdictStyle}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-display text-sm font-bold">
                  <VerdictIcon className="h-4 w-4" />
                  {verdict.verdict || 'Audience Verdict'}
                </span>
                {verdict.score !== null && verdict.score !== undefined && (
                  <span className="rounded-full bg-black/15 px-2 py-0.5 font-display text-xs font-extrabold dark:bg-white/15">
                    {verdict.score}/100
                  </span>
                )}
              </div>
              <p className="mt-1 text-[11px] leading-relaxed opacity-90">{verdict.summary}</p>
            </div>

            <div className={`rounded-xl border p-3.5 ${familyStyle.className}`}>
              <div className="flex items-center gap-1.5 font-display text-sm font-bold">
                <FamilyIcon className="h-4 w-4 shrink-0" />
                <span>{family.label || 'Check Rating'}</span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed opacity-90">{family.reason}</p>
            </div>
          </div>

          {/* Director, Producer, Lead Cast (Hero / Heroine) */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200/70 bg-white/60 p-3.5 dark:border-white/10 dark:bg-cinema-950/50">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <Clapperboard className="h-3.5 w-3.5 text-violet-400" />
                Director
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                {movie.directors?.length ? movie.directors.join(', ') : 'Not listed'}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/70 bg-white/60 p-3.5 dark:border-white/10 dark:bg-cinema-950/50">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <UserCheck className="h-3.5 w-3.5 text-pink-400" />
                Producer{movie.producers?.length > 1 ? 's' : ''}
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                {movie.producers?.length
                  ? movie.producers.slice(0, 4).join(', ')
                  : 'Not listed on Wikipedia'}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/70 bg-white/60 p-3.5 sm:col-span-2 dark:border-white/10 dark:bg-cinema-950/50">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <Users className="h-3.5 w-3.5 text-violet-400" />
                Lead Cast (Hero / Heroine & Starring)
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {leadPair.map((actor) => (
                  <span
                    key={actor}
                    className="rounded-full border border-violet-500/35 bg-violet-500/10 px-3 py-1 text-xs font-semibold text-violet-700 dark:text-violet-200"
                  >
                    ★ {actor}
                  </span>
                ))}
                {moreCast.map((actor) => (
                  <span
                    key={actor}
                    className="rounded-full border border-slate-300/70 bg-white/70 px-3 py-1 text-xs font-medium text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
                  >
                    {actor}
                  </span>
                ))}
                {leadCast.length === 0 && (
                  <span className="text-xs text-slate-500">Cast not listed</span>
                )}
              </div>
            </div>
          </div>

          {/* Plot & Awards */}
          {movie.plot && (
            <p className="break-words text-base leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
              <strong className="text-slate-900 dark:text-white">Story: </strong>
              {movie.plot}
            </p>
          )}
          {movie.awards && (
            <p className="inline-flex items-start gap-1.5 text-xs text-amber-700 dark:text-amber-300">
              <Award className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{movie.awards}</span>
            </p>
          )}

          {/* Live ML Sentiment Analysis on Wikipedia Critical Reception */}
          {recSent && recStyle && (
            <div className="rounded-xl border border-slate-200/80 bg-slate-100/70 p-4 dark:border-white/10 dark:bg-cinema-950/60">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-display text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  <Sparkles className="h-3.5 w-3.5 text-violet-400" />
                  AI Sentiment on Critical Reception
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${recStyle.badgeClass}`}
                >
                  <span aria-hidden="true">{recStyle.emoji}</span>
                  {recSent.sentiment} • {Math.round(recSent.confidence * 100)}%
                </span>
              </div>
              <p className="mt-2 break-words text-base italic leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
                “{recSent.excerpt}”
              </p>
              {recSent.word_highlights?.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {recSent.word_highlights.slice(0, 6).map((w) => (
                    <span
                      key={w.word}
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                        w.direction === 'positive'
                          ? 'border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-200'
                          : 'border-orange-500/30 bg-orange-500/10 text-orange-700 dark:text-orange-200'
                      }`}
                    >
                      {w.word}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* External reference links */}
          <div className="flex flex-col gap-2 pt-1 text-sm sm:flex-row sm:flex-wrap sm:items-center sm:gap-4 sm:text-xs">
            <div className="flex flex-wrap items-center gap-4">
              {movie.imdb_id && (
                <a
                  href={`https://www.imdb.com/title/${movie.imdb_id}/`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1.5 font-medium text-violet-600 hover:underline sm:min-h-0 dark:text-violet-300"
                >
                  IMDb Page <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              {movie.wikipedia_url && (
                <a
                  href={movie.wikipedia_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1.5 font-medium text-violet-600 hover:underline sm:min-h-0 dark:text-violet-300"
                >
                  Wikipedia <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
            <a
              href="#analyzer"
              className="inline-flex min-h-[44px] items-center gap-1 font-semibold text-pink-600 hover:underline sm:ml-auto sm:min-h-0 dark:text-pink-300"
            >
              Analyze your own review →
            </a>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
