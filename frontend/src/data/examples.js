export const EXAMPLE_REVIEWS = [
  {
    label: 'Rave Masterpiece',
    tone: 'positive',
    text: 'An unforgettable cinematic masterpiece! The cinematography is breathtaking, the performances are deeply moving, and the score elevates every single scene to pure perfection.',
  },
  {
    label: 'Harsh Letdown',
    tone: 'negative',
    text: 'A complete waste of two hours. The plot makes zero sense, the dialogue feels painfully stiff, and the pacing drags miserably from start to finish. Easily the worst movie of the year.',
  },
  {
    label: 'Mixed / Nuanced',
    tone: 'neutral',
    text: 'The visual effects and soundtrack are decent and the lead actor tries hard, though the story feels predictable and a bit uneven in the second half. Watchable, nothing special.',
  },
  {
    label: 'Sci-Fi Praise',
    tone: 'positive',
    text: 'Smart, thrilling, and surprisingly emotional sci-fi. The director balances mind-bending ideas with genuinely human characters—I walked out of the theater stunned.',
  },
  {
    label: 'Boring Sequel',
    tone: 'negative',
    text: 'Hollow, repetitive, and devoid of any charm the original had. Every joke falls flat and the ending feels rushed and lazy. Save your money and skip this sequel.',
  },
];

export const SENTIMENT_STYLES = {
  Positive: {
    emoji: '🍿',
    headline: 'Audience Loved It',
    gradientText: 'from-violet-400 via-fuchsia-400 to-pink-400',
    gradientBg: 'from-violet-600 to-pink-500',
    badgeClass:
      'bg-violet-100 text-violet-700 border-violet-200 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/30',
    glow: 'shadow-glow-positive',
    ring: 'border-violet-500/40',
    strokeStart: '#8B5CF6',
    strokeEnd: '#EC4899',
    color: '#A855F7',
  },
  Negative: {
    emoji: '🍅',
    headline: 'Tough Crowd',
    gradientText: 'from-red-400 via-rose-400 to-orange-400',
    gradientBg: 'from-red-600 to-orange-500',
    badgeClass:
      'bg-red-100 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-orange-300 dark:border-orange-500/30',
    glow: 'shadow-glow-negative',
    ring: 'border-orange-500/40',
    strokeStart: '#EF4444',
    strokeEnd: '#F97316',
    color: '#F97316',
  },
  Neutral: {
    emoji: '🎭',
    headline: 'Split Verdict',
    gradientText: 'from-slate-300 via-sky-300 to-slate-400',
    gradientBg: 'from-slate-500 to-sky-600',
    badgeClass:
      'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-500/15 dark:text-slate-300 dark:border-slate-500/30',
    glow: 'shadow-glow-neutral',
    ring: 'border-slate-400/40',
    strokeStart: '#64748B',
    strokeEnd: '#94A3B8',
    color: '#64748B',
  },
};

export const SAMPLE_BATCH_CSV = `review
"Brilliant storytelling, outstanding acting, and gorgeous visuals from the very first frame."
"Terrible pacing and awful script. I fell asleep halfway through this boring disaster."
"It was fine for a weekend watch—great soundtrack, okay plot, forgettable ending."
"One of the funniest and most heartwarming comedies I have seen in years!"
"Poor editing, wooden performances, and a completely disappointing climax."
`;
