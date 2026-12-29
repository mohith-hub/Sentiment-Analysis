import { useEffect, useRef, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { checkHealth, fetchModelInfo } from './api/sentiment';
import { useHistory } from './hooks/useHistory';
import { useTheme } from './hooks/useTheme';
import { ToastProvider } from './components/Toast';
import IntroLoader from './components/IntroLoader';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Analyzer from './components/Analyzer';
import BatchMode from './components/BatchMode';
import HowItWorks from './components/HowItWorks';
import AboutModel from './components/AboutModel';
import Footer from './components/Footer';

function AppContent() {
  const { theme, toggleTheme } = useTheme();
  const { history, addEntry, clearHistory } = useHistory();
  const [health, setHealth] = useState({ status: 'checking', model_loaded: false });
  const [modelInfo, setModelInfo] = useState(null);
  const [introDone, setIntroDone] = useState(false);
  const [introRevealed, setIntroRevealed] = useState(false);
  const headerLogoRef = useRef(null);

  useEffect(() => {
    let active = true;
    const loadStatus = async () => {
      try {
        const h = await checkHealth();
        if (!active) return;
        setHealth({ ...h, apiStatus: h.status, status: 'online' });
        const info = await fetchModelInfo();
        if (!active) return;
        setModelInfo(info);
      } catch {
        if (!active) return;
        setHealth({ status: 'offline', model_loaded: false });
      }
    };
    loadStatus();
    const timer = setInterval(loadStatus, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  return (
    <div className="cinema-grain relative min-h-dvh w-full max-w-full overflow-x-clip">
      {/* Plays on every load/refresh unless prefers-reduced-motion is enabled */}
      {!introDone && (
        <IntroLoader
          targetRef={headerLogoRef}
          onReveal={() => setIntroRevealed(true)}
          onComplete={() => {
            setIntroRevealed(true);
            setIntroDone(true);
          }}
        />
      )}

      {/* Persistent ambient backdrop */}
      <div className="pointer-events-none fixed inset-0 -z-20 cinema-mesh" />

      <Navbar
        health={health}
        theme={theme}
        onToggleTheme={toggleTheme}
        logoRef={headerLogoRef}
        introDone={introDone}
        introRevealed={introRevealed}
      />

      {/* Friendly backend offline / degraded banner */}
      {health.status === 'offline' && (
        <div
          role="alert"
          className="border-b border-orange-500/30 bg-orange-500/10 px-4 py-3 text-center text-sm font-medium text-orange-800 backdrop-blur dark:text-orange-200"
        >
          <span className="inline-flex flex-wrap items-center justify-center gap-1.5">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              Flask backend appears offline. Start it with{' '}
              <code className="break-all rounded bg-black/10 px-1.5 py-0.5 text-xs dark:bg-white/10">
                python backend/app.py
              </code>{' '}
              on port 5000.
            </span>
          </span>
        </div>
      )}

      <main>
        <Hero activeModel={modelInfo?.active_model} introRevealed={introRevealed} />
        <Analyzer
          history={history}
          onAddHistory={addEntry}
          onClearHistory={clearHistory}
          health={health}
        />
        <BatchMode />
        <HowItWorks pipelineSteps={modelInfo?.pipeline_steps} />
        <AboutModel modelInfo={modelInfo} />
      </main>

      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AppContent />
    </ToastProvider>
  );
}
