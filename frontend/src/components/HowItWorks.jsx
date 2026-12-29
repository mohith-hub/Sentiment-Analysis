import { motion } from 'framer-motion';
import {
  ArrowRight,
  Binary,
  BrainCircuit,
  FileText,
  Filter,
  Sparkles,
} from 'lucide-react';

const DEFAULT_STEPS = [
  {
    title: 'Raw Review',
    detail: 'Accepts free-form movie review text (up to 10,000 characters).',
  },
  {
    title: 'Text Cleaning',
    detail: 'Lowercasing, tokenization, and English stop-word filtering.',
  },
  {
    title: 'TF-IDF Vectorizer',
    detail: 'Scores unigrams & bigrams with sublinear TF scaling (35k vocab).',
  },
  {
    title: 'Linear SVM',
    detail: 'LinearSVC(C=1.0) hyperplane margin calibrated to P(Positive).',
  },
  {
    title: 'Sentiment & Words',
    detail: 'Maps Positive / Neutral / Negative plus exact word contributions.',
  },
];

const ICONS = [FileText, Filter, Binary, BrainCircuit, Sparkles];

export default function HowItWorks({ pipelineSteps }) {
  const steps = pipelineSteps?.length ? pipelineSteps : DEFAULT_STEPS;

  return (
    <section id="pipeline" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.45 }}
        className="mx-auto mb-12 max-w-2xl text-center"
      >
        <span className="text-xs font-semibold uppercase tracking-widest text-violet-600 dark:text-violet-400">
          Under the Hood
        </span>
        <h2 className="mt-2 font-display text-[clamp(1.75rem,6vw,2.5rem)] font-bold leading-tight tracking-tight text-slate-900 dark:text-white">
          How the pipeline works
        </h2>
        <p className="mt-3 text-base text-slate-600 sm:text-sm dark:text-slate-400">
          Every review travels through the exact preprocessing, vectorization, and classification
          stages powering the Flask backend.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {steps.map((step, idx) => {
          const Icon = ICONS[idx % ICONS.length];
          return (
            <motion.div
              key={step.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: idx * 0.06 }}
              className="relative flex min-w-0 flex-col"
            >
              <div className="glass-card-hover flex h-full flex-col p-5">
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/20 to-pink-500/20 text-violet-600 dark:text-violet-300">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="font-display text-xs font-bold text-slate-400">
                    0{idx + 1}
                  </span>
                </div>
                <h3 className="mt-4 font-display text-base font-semibold text-slate-900 lg:text-sm dark:text-white">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 lg:text-xs dark:text-slate-400">
                  {step.detail}
                </p>
              </div>

              {idx < steps.length - 1 && (
                <ArrowRight
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-3 top-1/2 z-10 hidden h-5 w-5 -translate-y-1/2 text-violet-400 lg:block"
                />
              )}
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
