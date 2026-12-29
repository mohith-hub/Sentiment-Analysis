import { Clapperboard, Github, Linkedin } from 'lucide-react';

// Update LinkedIn URL to your personal profile when ready
const GITHUB_URL = 'https://github.com/mohith-hub';
const LINKEDIN_URL = 'https://www.linkedin.com/';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200/70 bg-white/60 backdrop-blur-lg dark:border-white/10 dark:bg-cinema-950/70">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 px-4 py-8 text-center sm:flex-row sm:px-6 sm:text-left lg:px-8">
        <div className="flex flex-col items-center gap-2.5 sm:flex-row">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-pink-500 text-white">
            <Clapperboard className="h-5 w-5" />
          </span>
          <div className="text-base sm:text-sm">
            <p className="font-display font-semibold text-slate-900 dark:text-white">CineSense</p>
            <p className="text-sm text-slate-500 sm:text-xs dark:text-slate-400">
              Movie Review Sentiment Analysis • Built by Mohith
            </p>
          </div>
        </div>

        <div className="flex w-full items-center justify-center gap-3 sm:w-auto">
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub profile"
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full border border-slate-300/80 px-5 text-sm font-medium text-slate-700 transition hover:border-violet-400 hover:text-violet-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 sm:flex-none dark:border-white/15 dark:text-slate-300 dark:hover:text-white"
          >
            <Github className="h-4 w-4" />
            GitHub
          </a>
          <a
            href={LINKEDIN_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn profile"
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full border border-slate-300/80 px-5 text-sm font-medium text-slate-700 transition hover:border-violet-400 hover:text-violet-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 sm:flex-none dark:border-white/15 dark:text-slate-300 dark:hover:text-white"
          >
            <Linkedin className="h-4 w-4" />
            LinkedIn
          </a>
        </div>
      </div>
    </footer>
  );
}
