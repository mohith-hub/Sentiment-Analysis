import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDown, Film, Flame, Loader2, Search, Sparkles, X } from 'lucide-react';
import { searchMovie, suggestMovies } from '../api/sentiment';
import { useToast } from './Toast';
import MovieSearchCard from './MovieSearchCard';

const QUICK_MOVIES = ['Inception', 'RRR', '3 Idiots', 'Frozen', 'Interstellar', 'The Dark Knight'];

export default function Hero({ activeModel, introRevealed = true }) {
  const [query, setQuery] = useState('');
  const [movie, setMovie] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Live autocomplete + inline next-letter / next-word ghost prediction
  const [suggestions, setSuggestions] = useState([]);
  const [ghostPrediction, setGhostPrediction] = useState('');
  const [llmUsed, setLlmUsed] = useState(false);
  const [suggestLoading, setSuggestLoading] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const searchBoxRef = useRef(null);
  const skipNextSuggestRef = useRef(false);
  const pushToast = useToast();

  const accuracyPct = activeModel?.test_accuracy
    ? `${(activeModel.test_accuracy * 100).toFixed(1)}%`
    : '87.8%';

  // Close suggestions dropdown on outside click
  useEffect(() => {
    const onPointerDown = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  // Debounced popularity-ranked prediction & OMDb lookup (starts at 1 character!)
  useEffect(() => {
    if (skipNextSuggestRef.current) {
      skipNextSuggestRef.current = false;
      return;
    }

    const trimmed = query.trim();
    if (!trimmed) {
      setSuggestions([]);
      setGhostPrediction('');
      setLlmUsed(false);
      setDropdownOpen(false);
      setSuggestLoading(false);
      setActiveIndex(-1);
      return;
    }

    // Instant local ghost completion refinement from already-loaded suggestions (0ms!)
    const instantMatch = suggestions.find(
      (s) => s.title.toLowerCase().startsWith(query.toLowerCase()) && s.title.length > query.length
    );
    if (instantMatch) {
      setGhostPrediction(instantMatch.title);
    } else if (
      ghostPrediction &&
      !ghostPrediction.toLowerCase().startsWith(query.toLowerCase())
    ) {
      setGhostPrediction('');
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSuggestLoading(true);
      setDropdownOpen(true);
      try {
        const data = await suggestMovies(trimmed, controller.signal);
        if (!controller.signal.aborted) {
          setSuggestions(data?.suggestions || []);
          setGhostPrediction(data?.prediction || '');
          setLlmUsed(Boolean(data?.llm_used));
          setActiveIndex(-1);
        }
      } catch (err) {
        if (err.name !== 'AbortError') {
          setSuggestions([]);
          setGhostPrediction('');
        }
      } finally {
        if (!controller.signal.aborted) {
          setSuggestLoading(false);
        }
      }
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  // Compute remaining tail of ghost completion strictly matching typed prefix
  const ghostTail =
    query &&
    ghostPrediction &&
    ghostPrediction.toLowerCase().startsWith(query.toLowerCase()) &&
    ghostPrediction.length > query.length
      ? ghostPrediction.slice(query.length)
      : '';

  const handleSearch = async (targetTitle = query, imdbId = null) => {
    const trimmed = targetTitle.trim();
    if (!trimmed && !imdbId) {
      setError('Please enter a movie name to search.');
      pushToast('Enter a movie name first.', 'error');
      return;
    }

    skipNextSuggestRef.current = true;
    setQuery(trimmed);
    setGhostPrediction('');
    setDropdownOpen(false);
    setActiveIndex(-1);
    setError(null);
    setLoading(true);
    try {
      const data = await searchMovie(trimmed, imdbId);
      setMovie(data);
      pushToast(`Loaded ${data.title} (${data.watch_verdict?.verdict || 'Found'})`, 'success');
    } catch (err) {
      setMovie(null);
      setError(err.message);
      pushToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const acceptGhostCompletion = () => {
    if (!ghostTail) return false;
    setQuery(ghostPrediction);
    return true;
  };

  const handleInputKeyDown = (e) => {
    // Tab or ArrowRight at the end of input accepts the predicted movie title
    if (
      ghostTail &&
      (e.key === 'Tab' ||
        (e.key === 'ArrowRight' && e.currentTarget.selectionStart === query.length))
    ) {
      e.preventDefault();
      acceptGhostCompletion();
      return;
    }

    if (!dropdownOpen || suggestions.length === 0) {
      if (e.key === 'Escape') setDropdownOpen(false);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === 'Escape') {
      setDropdownOpen(false);
      setActiveIndex(-1);
    } else if (e.key === 'Enter' && activeIndex >= 0) {
      e.preventDefault();
      const picked = suggestions[activeIndex];
      handleSearch(picked.title, picked.imdb_id);
    }
  };

  return (
    <section
      id="top"
      className="relative overflow-x-clip border-b border-slate-200/60 dark:border-white/10"
    >
      {/* Royalty-free AI-generated cinema backdrop */}
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <img
          src="/images/hero-cinema.jpg"
          alt="Moody cinema theater backdrop with blurred violet projector beams and glowing film strips"
          decoding="async"
          className="h-full w-full max-w-full object-cover object-center opacity-20 md:scale-105 md:opacity-30 md:blur-[2px] dark:opacity-45 md:dark:opacity-65"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-slate-50/80 via-slate-50/85 to-slate-50 dark:from-cinema-900/55 dark:via-cinema-900/70 dark:to-cinema-900" />
        <div className="absolute inset-0 cinema-mesh md:animate-pulse-soft" />
      </div>

      <div className="mx-auto flex max-w-7xl flex-col items-center px-4 pb-16 pt-12 text-center sm:px-6 sm:pb-24 sm:pt-20 lg:px-8 lg:pt-24">
        <motion.div
          initial={false}
          animate={introRevealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
          transition={{ duration: 0.45, delay: introRevealed ? 0.14 : 0 }}
          className="mb-6 inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-violet-700 backdrop-blur-md dark:text-violet-300"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>AI-Powered Movie Review Intelligence</span>
        </motion.div>

        <motion.h1
          initial={false}
          animate={introRevealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={{ duration: 0.5, delay: introRevealed ? 0.22 : 0 }}
          className="max-w-4xl font-display text-[clamp(2rem,8vw,4.5rem)] font-extrabold leading-[1.08] tracking-tight text-slate-900 dark:text-white"
        >
          Know how the{' '}
          <span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-pink-400 bg-clip-text text-transparent">
            audience feels.
          </span>
        </motion.h1>

        <motion.p
          initial={false}
          animate={introRevealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
          transition={{ duration: 0.5, delay: introRevealed ? 0.3 : 0 }}
          className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300"
        >
          Search any movie for its verdict, family-friendliness, cast & crew, and live AI
          sentiment—or scroll down to analyze your own review.
        </motion.p>

        {/* Hero Movie Search Bar + Inline Ghost Prediction + Popular Suggestions */}
        <motion.div
          ref={searchBoxRef}
          initial={false}
          animate={introRevealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={{ duration: 0.5, delay: introRevealed ? 0.38 : 0 }}
          className="relative z-30 mt-8 w-full max-w-2xl"
        >
          <div className="relative">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSearch();
              }}
              role="search"
              aria-label="Search for a movie"
            >
              <div className="flex flex-col gap-2 rounded-2xl border border-slate-300/80 bg-white/90 p-2 shadow-xl backdrop-blur-md sm:flex-row sm:items-center md:backdrop-blur-xl dark:border-white/15 dark:bg-cinema-800/85 md:dark:bg-cinema-800/80 dark:shadow-glow-brand">
                <div className="relative flex min-h-[48px] flex-1 items-center">
                  <Search className="pointer-events-none ml-3 h-5 w-5 shrink-0 text-violet-500 dark:text-violet-300" />

                  {/* Input wrapper with inline ghost-text next-letter / next-word completion */}
                  <div className="relative flex-1 overflow-hidden">
                    {ghostTail && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 flex items-center overflow-hidden whitespace-pre px-3 py-2.5 text-base"
                      >
                        <span className="invisible">{query}</span>
                        <span className="text-slate-400/70 dark:text-violet-300/45">
                          {ghostTail}
                        </span>
                      </div>
                    )}
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => {
                        setQuery(e.target.value);
                        if (error) setError(null);
                      }}
                      onFocus={() => {
                        if (suggestions.length > 0) setDropdownOpen(true);
                      }}
                      onKeyDown={handleInputKeyDown}
                      placeholder="Search a movie… Inception, RRR"
                      aria-label="Movie name"
                      aria-autocomplete="both"
                      aria-expanded={dropdownOpen && (suggestLoading || suggestions.length > 0)}
                      aria-controls="movie-suggestions-listbox"
                      autoComplete="off"
                      spellCheck={false}
                      className="relative z-10 min-h-[44px] w-full bg-transparent px-3 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white dark:placeholder:text-slate-400"
                    />
                  </div>

                  {ghostTail && (
                    <button
                      type="button"
                      onClick={acceptGhostCompletion}
                      title="Accept predicted movie title"
                      className="mr-1.5 hidden shrink-0 rounded-md border border-violet-400/35 bg-violet-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-violet-600 transition hover:bg-violet-500/20 sm:inline-flex dark:text-violet-300"
                    >
                      Tab ⇥
                    </button>
                  )}

                  {suggestLoading && (
                    <Loader2 className="mr-2 h-4 w-4 shrink-0 animate-spin text-violet-400" />
                  )}
                  {query && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery('');
                        setSuggestions([]);
                        setGhostPrediction('');
                        setDropdownOpen(false);
                        setError(null);
                      }}
                      aria-label="Clear search"
                      className="mr-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="gradient-btn inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-6 py-3 text-base font-semibold text-white disabled:opacity-65 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 sm:w-auto sm:text-sm"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Searching…</span>
                    </>
                  ) : (
                    <>
                      <Search className="h-4 w-4" />
                      <span>Check Movie</span>
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* Popularity-Ranked Suggestions Dropdown (poster thumbnail on right side) */}
            <AnimatePresence>
              {dropdownOpen && query.trim().length >= 1 && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.99 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.99 }}
                  transition={{ duration: 0.16 }}
                  className="absolute left-0 right-0 top-full z-40 mt-2 overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 text-left shadow-2xl backdrop-blur-md md:backdrop-blur-2xl dark:border-white/15 dark:bg-cinema-800/95"
                >
                  {llmUsed && (
                    <div className="flex items-center gap-1.5 border-b border-slate-200/70 bg-violet-500/5 px-4 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-violet-600 dark:border-white/5 dark:text-violet-300">
                      <Sparkles className="h-3 w-3" />
                      <span>LLM-Enhanced Predictions</span>
                    </div>
                  )}

                  {suggestLoading && suggestions.length === 0 ? (
                    <div className="flex items-center gap-2.5 px-4 py-4 text-xs text-slate-500 dark:text-slate-300">
                      <Loader2 className="h-4 w-4 animate-spin text-violet-400" />
                      <span>Predicting most popular matches…</span>
                    </div>
                  ) : suggestions.length === 0 ? (
                    <div className="px-4 py-4 text-xs text-slate-500 dark:text-slate-400">
                      No instant matches for “{query.trim()}”. Press <strong>Check Movie</strong> to search.
                    </div>
                  ) : (
                    <ul
                      id="movie-suggestions-listbox"
                      role="listbox"
                      aria-label="Movie suggestions"
                      className="max-h-[52dvh] divide-y divide-slate-200/70 overflow-y-auto overscroll-contain sm:max-h-80 dark:divide-white/5"
                    >
                      {suggestions.map((item, idx) => {
                        const isActive = idx === activeIndex;
                        return (
                          <li
                            key={item.imdb_id || `${item.title}-${idx}`}
                            role="option"
                            aria-selected={isActive}
                          >
                            <button
                              type="button"
                              onMouseEnter={() => setActiveIndex(idx)}
                              onClick={() => handleSearch(item.title, item.imdb_id)}
                              className={`flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition sm:gap-4 ${
                                isActive
                                  ? 'bg-violet-500/15 dark:bg-violet-500/20'
                                  : 'hover:bg-slate-100/80 dark:hover:bg-white/5'
                              }`}
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="truncate font-display text-sm font-semibold text-slate-900 dark:text-white">
                                    {item.title}
                                  </p>
                                  {item.is_top_popular && (
                                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-pink-500/35 bg-gradient-to-r from-violet-500/15 to-pink-500/15 px-2 py-0.5 text-[10px] font-semibold text-pink-600 dark:text-pink-300">
                                      <Flame className="h-2.5 w-2.5" />
                                      Most Popular
                                    </span>
                                  )}
                                </div>
                                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                  {item.year || 'Movie'}
                                  {item.is_popular && !item.is_top_popular ? ' • Popular' : ''}
                                  {' • '}Click for verdict & sentiment
                                </p>
                              </div>

                              {/* Small poster thumbnail on the right-hand side */}
                              <div className="h-14 w-10 shrink-0 overflow-hidden rounded-lg border border-slate-200/80 bg-slate-200/60 shadow-sm dark:border-white/10 dark:bg-cinema-950/80">
                                {item.poster ? (
                                  <img
                                    src={item.poster}
                                    alt={`${item.title} poster thumbnail`}
                                    loading="lazy"
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center text-slate-400">
                                    <Film className="h-4 w-4 opacity-60" />
                                  </div>
                                )}
                              </div>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Try:
            </span>
            {QUICK_MOVIES.map((title) => (
              <button
                key={title}
                type="button"
                onClick={() => handleSearch(title)}
                className="inline-flex min-h-[44px] items-center rounded-full border border-slate-300/80 bg-white/70 px-4 text-sm font-medium text-slate-700 transition hover:border-violet-400 hover:bg-violet-500/10 hover:text-violet-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 sm:min-h-[38px] sm:px-3.5 sm:text-xs dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:border-violet-400/60 dark:hover:text-violet-200"
              >
                {title}
              </button>
            ))}
          </div>
        </motion.div>

        {/* Live Movie Lookup Card */}
        <MovieSearchCard
          movie={movie}
          loading={loading}
          error={error}
          onClose={() => {
            setMovie(null);
            setError(null);
          }}
        />

        {/* Secondary CTAs */}
        <motion.div
          initial={false}
          animate={introRevealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
          transition={{ duration: 0.5, delay: introRevealed ? 0.46 : 0 }}
          className="mt-8 flex w-full max-w-md flex-col items-stretch justify-center gap-3 sm:mt-9 sm:max-w-none sm:flex-row sm:items-center sm:gap-4"
        >
          <a
            href="#analyzer"
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-violet-500/40 bg-violet-500/10 px-6 py-3 text-base font-semibold text-violet-700 backdrop-blur-md transition hover:bg-violet-500/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 sm:min-h-[44px] sm:py-2.5 sm:text-sm dark:text-violet-200"
          >
            <span>Analyze a Custom Review</span>
            <ArrowDown className="h-4 w-4" />
          </a>
          <a
            href="#batch"
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-slate-300 bg-white/80 px-6 py-3 text-base font-semibold text-slate-800 backdrop-blur-md transition hover:border-violet-400 hover:text-violet-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 sm:min-h-[44px] sm:py-2.5 sm:text-sm dark:border-white/15 dark:bg-white/5 dark:text-slate-100 dark:hover:border-violet-400/50 dark:hover:bg-white/10"
          >
            <Film className="h-4 w-4" />
            <span>Batch CSV Mode</span>
          </a>
        </motion.div>

        {/* Quick stats strip */}
        <motion.div
          initial={false}
          animate={introRevealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={{ duration: 0.55, delay: introRevealed ? 0.54 : 0 }}
          className="mt-12 grid w-full max-w-3xl grid-cols-1 gap-4 sm:grid-cols-3"
        >
          {[
            { label: 'Active Test Accuracy', value: accuracyPct },
            { label: 'IMDB Training Corpus', value: '50,000' },
            { label: 'Sentiment Spectrum', value: '3 Classes' },
          ].map((stat) => (
            <div key={stat.label} className="glass-card px-5 py-4 text-center">
              <p className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                {stat.value}
              </p>
              <p className="mt-1 text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {stat.label}
              </p>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
