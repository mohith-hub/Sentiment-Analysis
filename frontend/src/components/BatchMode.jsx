import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Download, FileSpreadsheet, Loader2, Upload } from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { predictBatchCsv } from '../api/sentiment';
import { SAMPLE_BATCH_CSV, SENTIMENT_STYLES } from '../data/examples';
import { useToast } from './Toast';

const PIE_COLORS = {
  Positive: '#A855F7',
  Negative: '#F97316',
  Neutral: '#64748B',
};

function downloadCsv(filename, content) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  return `"${str.replace(/"/g, '""')}"`;
}

export default function BatchMode() {
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fileName, setFileName] = useState('');
  const [batchData, setBatchData] = useState(null);
  const [error, setError] = useState(null);
  const inputRef = useRef(null);
  const pushToast = useToast();

  const processFile = async (file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setError('Please upload a valid .csv file.');
      pushToast('Only .csv files are supported.', 'error');
      return;
    }

    setFileName(file.name);
    setError(null);
    setLoading(true);
    try {
      const data = await predictBatchCsv(file);
      setBatchData(data);
      pushToast(`Analyzed ${data.count} reviews from ${file.name}`, 'success');
    } catch (err) {
      setBatchData(null);
      setError(err.message);
      pushToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    processFile(file);
  };

  const handleDownloadSample = () => {
    downloadCsv('sample_movie_reviews.csv', SAMPLE_BATCH_CSV);
    pushToast('Downloaded sample CSV template.', 'info');
  };

  const handleExportResults = () => {
    if (!batchData?.results?.length) return;
    const header = 'id,sentiment,confidence,prob_positive,prob_negative,review';
    const rows = batchData.results.map((r) =>
      [
        r.id,
        r.sentiment,
        r.confidence,
        r.probabilities?.positive ?? '',
        r.probabilities?.negative ?? '',
        escapeCsvCell(r.review),
      ].join(',')
    );
    downloadCsv('sentiment_results.csv', [header, ...rows].join('\n'));
    pushToast('Exported sentiment_results.csv', 'success');
  };

  const chartData = batchData
    ? ['Positive', 'Negative', 'Neutral']
        .map((name) => ({ name, value: batchData.summary[name] || 0 }))
        .filter((d) => d.value > 0)
    : [];

  return (
    <section
      id="batch"
      className="border-y border-slate-200/70 bg-slate-100/50 py-12 sm:py-20 dark:border-white/10 dark:bg-cinema-950/40"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
        >
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-pink-600 dark:text-pink-400">
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Batch CSV Mode
            </span>
            <h2 className="mt-2 font-display text-[clamp(1.75rem,6vw,2.5rem)] font-bold leading-tight tracking-tight text-slate-900 dark:text-white">
              Analyze hundreds of reviews at once
            </h2>
          </div>

          <button
            type="button"
            onClick={handleDownloadSample}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-slate-300 bg-white/80 px-5 text-sm font-semibold text-slate-700 transition hover:border-violet-400 hover:text-violet-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 sm:w-auto sm:text-xs dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
          >
            <Download className="h-3.5 w-3.5" />
            Sample CSV
          </button>
        </motion.div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Drop zone + donut summary */}
          <div className="flex min-w-0 flex-col gap-6 lg:col-span-5">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              className={`glass-card flex cursor-pointer flex-col items-center justify-center border-2 border-dashed p-8 text-center transition ${
                dragging
                  ? 'border-violet-500 bg-violet-500/10'
                  : 'border-slate-300/90 hover:border-violet-400/70 dark:border-white/15'
              }`}
              onClick={() => inputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  inputRef.current?.click();
                }
              }}
              role="button"
              tabIndex={0}
              aria-label="Upload CSV file of movie reviews"
            >
              <input
                ref={inputRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => {
                  processFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />

              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/20 to-pink-500/20 text-violet-500 dark:text-violet-300">
                {loading ? (
                  <Loader2 className="h-7 w-7 animate-spin" />
                ) : (
                  <Upload className="h-7 w-7" />
                )}
              </div>

              <h3 className="mt-4 font-display text-base font-semibold text-slate-900 dark:text-white">
                {loading ? 'Processing CSV…' : fileName || 'Drop your CSV file here'}
              </h3>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                Auto-detects columns named <code>review</code>, <code>text</code>, or the first column (up to 500 rows).
              </p>

              {error && (
                <p className="mt-3 rounded-lg bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-600 dark:text-orange-300">
                  {error}
                </p>
              )}
            </div>

            {/* Donut Chart Card */}
            <div className="glass-card p-6">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Sentiment Split
              </h3>
              {chartData.length === 0 ? (
                <div className="flex h-52 items-center justify-center text-sm text-slate-500 dark:text-slate-400">
                  Upload a CSV to visualize the audience breakdown.
                </div>
              ) : (
                <>
                  <div className="h-56 w-full sm:h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={chartData}
                          dataKey="value"
                          nameKey="name"
                          innerRadius="54%"
                          outerRadius="78%"
                          paddingAngle={4}
                          stroke="none"
                        >
                          {chartData.map((entry) => (
                            <Cell key={entry.name} fill={PIE_COLORS[entry.name]} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0e1126',
                            border: '1px solid rgba(255,255,255,0.12)',
                            borderRadius: '12px',
                            color: '#f8fafc',
                            fontSize: '12px',
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                    {['Positive', 'Negative', 'Neutral'].map((label) => (
                      <div
                        key={label}
                        className="rounded-xl border border-slate-200/70 bg-white/60 px-2 py-2.5 dark:border-white/10 dark:bg-cinema-950/50"
                      >
                        <p
                          className="font-display text-xl font-bold"
                          style={{ color: PIE_COLORS[label] }}
                        >
                          {batchData.summary[label] || 0}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">{label}</p>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Results Table */}
          <div className="glass-card flex min-w-0 flex-col p-4 sm:p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Batch Results
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {batchData
                    ? `${batchData.count} reviews analyzed in ${batchData.processing_ms} ms (column: ${batchData.source_column})`
                    : 'No batch run yet'}
                </p>
              </div>
              {batchData?.results?.length > 0 && (
                <button
                  type="button"
                  onClick={handleExportResults}
                  className="gradient-btn inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-white sm:w-auto sm:text-xs"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download Results
                </button>
              )}
            </div>

            {loading ? (
              <div className="mt-6 space-y-3">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="h-12 animate-pulse rounded-xl bg-slate-200 dark:bg-white/5" />
                ))}
              </div>
            ) : !batchData ? (
              <div className="flex flex-1 min-h-[260px] flex-col items-center justify-center text-center text-sm text-slate-500 dark:text-slate-400">
                <FileSpreadsheet className="mb-3 h-10 w-10 opacity-40" />
                <p>Results will populate in this sortable table once your CSV finishes analyzing.</p>
              </div>
            ) : (
              <>
                <p className="mt-3 text-xs text-slate-500 sm:hidden dark:text-slate-400">
                  Swipe table horizontally to see all columns →
                </p>
                <div className="mt-2 max-h-[430px] w-full overflow-x-auto overflow-y-auto rounded-xl border border-slate-200/70 sm:mt-4 dark:border-white/10">
                  <table className="w-full min-w-[540px] text-left text-sm">
                  <thead className="sticky top-0 bg-slate-100/95 text-xs uppercase tracking-wider text-slate-600 backdrop-blur dark:bg-cinema-800/95 dark:text-slate-300">
                    <tr>
                      <th className="px-3.5 py-3 font-semibold">#</th>
                      <th className="px-3.5 py-3 font-semibold">Review</th>
                      <th className="px-3.5 py-3 font-semibold">Sentiment</th>
                      <th className="px-3.5 py-3 text-right font-semibold">Confidence</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70 dark:divide-white/5">
                    {batchData.results.map((row) => {
                      const style = SENTIMENT_STYLES[row.sentiment] || SENTIMENT_STYLES.Neutral;
                      return (
                        <tr
                          key={row.id}
                          className="transition hover:bg-slate-100/70 dark:hover:bg-white/[0.03]"
                        >
                          <td className="px-3.5 py-3 text-xs text-slate-500">{row.id}</td>
                          <td className="max-w-md px-3.5 py-3 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                            <span className="line-clamp-2">{row.review}</span>
                          </td>
                          <td className="whitespace-nowrap px-3.5 py-3">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${style.badgeClass}`}
                            >
                              <span aria-hidden="true">{style.emoji}</span>
                              {row.sentiment}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-3.5 py-3 text-right font-mono text-xs font-semibold text-slate-700 dark:text-slate-200">
                            {Math.round(row.confidence * 100)}%
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
