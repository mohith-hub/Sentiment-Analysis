import { useState } from 'react';
import { Menu, Moon, Sun, Wifi, WifiOff, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import LogoIcon from './LogoIcon';

const NAV_LINKS = [
  { href: '#analyzer', label: 'Analyzer' },
  { href: '#batch', label: 'Batch CSV' },
  { href: '#pipeline', label: 'How It Works' },
  { href: '#about', label: 'Model' },
];

export default function Navbar({
  health,
  theme,
  onToggleTheme,
  logoRef,
  introDone = true,
  introRevealed = true,
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  const isOnline = health.status === 'online' && health.model_loaded;
  const isChecking = health.status === 'checking';

  const statusLabel = isChecking
    ? 'Connecting…'
    : isOnline
    ? 'API Live'
    : health.status === 'online'
    ? 'Model Missing'
    : 'Backend Offline';

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/75 backdrop-blur-xl dark:border-white/10 dark:bg-cinema-900/75">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <a
          href="#top"
          className="group flex items-center gap-2.5 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
        >
          {/* Header logo keeps its exact layout box at opacity-0 until the intro logo lands */}
          <LogoIcon
            ref={logoRef}
            className={`h-9 w-9 transition-transform duration-300 group-hover:scale-105 ${
              introDone ? 'opacity-100' : 'opacity-0'
            }`}
          />
          <motion.span
            initial={false}
            animate={introRevealed ? { opacity: 1, x: 0 } : { opacity: 0, x: -12 }}
            transition={{ duration: 0.45, delay: introRevealed ? 0.12 : 0, ease: [0.22, 1, 0.36, 1] }}
            className="font-display text-lg font-bold tracking-tight"
          >
            Cine<span className="bg-gradient-to-r from-violet-400 to-pink-400 bg-clip-text text-transparent">Sense</span>
          </motion.span>
        </a>

        <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link, idx) => (
            <motion.a
              key={link.href}
              href={link.href}
              initial={false}
              animate={introRevealed ? { opacity: 1, y: 0 } : { opacity: 0, y: -8 }}
              transition={{
                duration: 0.35,
                delay: introRevealed ? 0.18 + idx * 0.05 : 0,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-200/60 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white"
            >
              {link.label}
            </motion.a>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <div
            title={health.model_name || statusLabel}
            className={`hidden items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium sm:flex ${
              isOnline
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                : isChecking
                ? 'border-slate-300/60 bg-slate-100 text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300'
                : 'border-orange-500/30 bg-orange-500/10 text-orange-700 dark:text-orange-300'
            }`}
          >
            {isOnline ? (
              <Wifi className="h-3.5 w-3.5" />
            ) : (
              <WifiOff className="h-3.5 w-3.5" />
            )}
            <span>{statusLabel}</span>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200/80 bg-white/70 text-slate-700 transition hover:border-violet-400/60 hover:text-violet-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:text-violet-300"
          >
            {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200/80 bg-white/70 text-slate-700 md:hidden dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {menuOpen && (
          <motion.nav
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            aria-label="Mobile navigation"
            className="overflow-hidden border-t border-slate-200/70 bg-white/95 backdrop-blur-md md:hidden dark:border-white/10 dark:bg-cinema-900/95"
          >
            <div className="flex flex-col gap-1 px-4 py-3">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className="flex min-h-[44px] items-center rounded-xl px-3.5 text-base font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/5"
                >
                  {link.label}
                </a>
              ))}
              <div className="mt-1 flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200/60 bg-slate-100/70 px-3.5 text-sm font-medium text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    isOnline ? 'bg-emerald-400' : isChecking ? 'bg-slate-400' : 'bg-orange-400'
                  }`}
                />
                <span>{statusLabel}</span>
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
