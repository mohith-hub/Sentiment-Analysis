import { motion } from 'framer-motion';
import { Award, Cpu, Database, Layers } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const DEFAULT_BENCHMARKS = [
  { name: 'USE v4 + Dense', accuracy: 0.9016 },
  { name: 'Active Linear SVM', accuracy: 0.8783 },
  { name: 'GRU (mask_zero)', accuracy: 0.8756 },
  { name: 'Linear SVC (2k)', accuracy: 0.8409 },
  { name: 'Logistic Reg.', accuracy: 0.8303 },
  { name: 'Decision Tree', accuracy: 0.6515 },
  { name: 'Gaussian NB', accuracy: 0.6348 },
];

export default function AboutModel({ modelInfo }) {
  const active = modelInfo?.active_model;
  const techStack = modelInfo?.tech_stack || [
    'Python 3.10',
    'Flask + CORS',
    'TensorFlow 2.15',
    'Universal Sentence Encoder v4',
    'scikit-learn',
    'TF-IDF + Linear SVM',
    'React 18 + Vite',
    'Tailwind CSS',
    'Framer Motion',
    'Recharts',
  ];

  const chartBenchmarks = (modelInfo?.benchmarks || DEFAULT_BENCHMARKS).map((b) => ({
    name: b.name.length > 16 ? `${b.name.slice(0, 15)}…` : b.name,
    fullName: b.name,
    pct: Number((b.accuracy * 100).toFixed(2)),
    source: b.source,
  }));

  if (active?.test_accuracy && !chartBenchmarks.some((b) => b.fullName.includes('Active'))) {
    chartBenchmarks.splice(1, 0, {
      name: 'Active SVM (25k)',
      fullName: active.model_name || 'Active TF-IDF + Linear SVM',
      pct: Number((active.test_accuracy * 100).toFixed(2)),
      source: 'backend/svc_model.joblib',
    });
  }

  return (
    <section
      id="about"
      className="border-t border-slate-200/70 bg-slate-100/40 py-12 sm:py-20 dark:border-white/10 dark:bg-cinema-950/35"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="mb-10"
        >
          <span className="text-xs font-semibold uppercase tracking-widest text-pink-600 dark:text-pink-400">
            About the Model
          </span>
          <h2 className="mt-2 font-display text-[clamp(1.75rem,6vw,2.5rem)] font-bold leading-tight tracking-tight text-slate-900 dark:text-white">
            Benchmarks, metrics & cinema stack
          </h2>
        </motion.div>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Active model card */}
          <div className="glass-card min-w-0 p-4 sm:p-6 lg:col-span-5">
            <div className="flex items-center gap-2 text-violet-600 dark:text-violet-300">
              <Cpu className="h-5 w-5" />
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                {active?.model_name || 'TF-IDF + Linear SVM'}
              </h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {active?.algorithm ||
                "LinearSVC(C=1.0) + TfidfVectorizer(stop_words='english', ngram_range=(1, 2))"}
            </p>

            <dl className="mt-5 grid grid-cols-2 gap-3">
              {[
                {
                  icon: Award,
                  label: 'Test Accuracy',
                  value: active?.test_accuracy
                    ? `${(active.test_accuracy * 100).toFixed(2)}%`
                    : '87.83%',
                },
                {
                  icon: Database,
                  label: 'Test Reviews',
                  value: active?.test_samples ? active.test_samples.toLocaleString() : '25,000',
                },
                {
                  icon: Layers,
                  label: 'F1 Positive',
                  value: active?.f1_positive ? `${(active.f1_positive * 100).toFixed(1)}%` : '87.7%',
                },
                {
                  icon: Layers,
                  label: 'F1 Negative',
                  value: active?.f1_negative ? `${(active.f1_negative * 100).toFixed(1)}%` : '87.9%',
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-slate-200/70 bg-white/60 p-3.5 dark:border-white/10 dark:bg-cinema-950/50"
                >
                  <dt className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <item.icon className="h-3.5 w-3.5 text-violet-400" />
                    {item.label}
                  </dt>
                  <dd className="mt-1.5 font-display text-xl font-bold text-slate-900 dark:text-white">
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>

            <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
              Dataset: {active?.dataset || 'IMDB Movie Reviews (50,000 reviews via Keras)'}.
              The Flask API also auto-loads <code>movie_sentiment_model.keras</code> (Universal Sentence Encoder v4, 90.16% peak val acc) whenever placed in <code>backend/</code>.
            </p>
          </div>

          {/* Model Comparison Bar Chart */}
          <div className="glass-card min-w-0 overflow-hidden p-4 sm:p-6 lg:col-span-7">
            <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Model Accuracy Comparison (%)
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Recorded from <code>clg_project.ipynb</code>,{' '}
              <code>sentiment-analysis-on-imdb-movie-reviews.ipynb</code>, and the live backend model.
            </p>

            <div className="mt-4 h-72 w-full sm:h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartBenchmarks} margin={{ top: 8, right: 8, left: -18, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: '#94a3b8', fontSize: 10 }}
                    angle={-32}
                    textAnchor="end"
                    height={70}
                    interval={0}
                  />
                  <YAxis
                    domain={[50, 100]}
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <Tooltip
                    formatter={(value, _name, props) => [`${value}%`, props.payload.fullName]}
                    contentStyle={{
                      backgroundColor: '#0e1126',
                      border: '1px solid rgba(255,255,255,0.14)',
                      borderRadius: '12px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="pct" radius={[8, 8, 0, 0]}>
                    {chartBenchmarks.map((entry, idx) => (
                      <Cell
                        key={entry.fullName}
                        fill={idx === 0 ? '#A855F7' : idx === 1 ? '#EC4899' : '#6366F1'}
                        fillOpacity={idx < 3 ? 0.95 : 0.65}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Cinema Illustration Card */}
          <div className="glass-card min-w-0 overflow-hidden p-0 lg:col-span-5">
            <div className="relative aspect-[16/10] w-full lg:aspect-auto lg:h-full">
              <img
                src="/images/cinema-illustration.jpg"
                alt="3D cinema illustration featuring a minimalist clapperboard, glowing film reel, and popcorn bucket"
                loading="lazy"
                className="h-full w-full max-w-full object-cover object-center transition-transform duration-700 md:hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-cinema-950/85 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-5 right-5">
                <p className="font-display text-sm font-semibold text-white">
                  Built for Critics, Filmmakers & Fans
                </p>
                <p className="text-xs text-slate-300">
                  Real-time NLP inference with transparent per-word margin weights.
                </p>
              </div>
            </div>
          </div>

          {/* Tech Stack Card */}
          <div className="glass-card flex min-w-0 flex-col justify-center p-4 sm:p-6 lg:col-span-7">
            <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Tech Stack
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              End-to-end Python ML serving paired with a responsive React + Tailwind interface.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              {techStack.map((tech) => (
                <span
                  key={tech}
                  className="rounded-full border border-violet-500/25 bg-violet-500/10 px-3.5 py-1.5 text-xs font-medium text-violet-700 transition hover:border-pink-400/50 hover:bg-pink-500/10 dark:text-violet-200"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
