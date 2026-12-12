import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BillInput } from './components/BillInput';
import { CaseSelect } from './components/CaseSelect';
import { CheckoutBar } from './components/CheckoutBar';
import { CategoryTabs, ComponentGrid } from './components/ComponentGrid';
import { FlyToCart, type Flyer } from './components/FlyToCart';
import { LangToggle, Logo, QuoteButton } from './components/Header';
import { ImpactPanel } from './components/ImpactPanel';
import { QuoteSummary } from './components/QuoteSummary';
import { Stage } from './components/Stage';
import { Toast } from './components/Toast';
import { useT } from './i18n/LanguageContext';
import { summarize } from './lib/calc';
import { computeImpact, recommend } from './lib/impact';
import { useBuild } from './state/useBuild';

function ImpactSheet({ open, onClose, children }: { open: boolean; onClose: () => void; children: React.ReactNode }) {
  const { t } = useT();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-40 flex items-end lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-ink/50" onClick={onClose} aria-hidden="true" />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={t('impactTitle')}
            className="relative max-h-[85vh] w-full overflow-y-auto rounded-t-[26px] bg-mist p-3 pb-[max(16px,env(safe-area-inset-bottom))]"
            initial={{ y: 60 }}
            animate={{ y: 0 }}
            exit={{ y: 60 }}
            transition={{ type: 'spring', stiffness: 380, damping: 34 }}
          >
            <div className="flex items-center justify-between px-2 pb-2 pt-1">
              <h2 className="font-display text-lg font-bold">{t('impactTitle')}</h2>
              <button type="button" onClick={onClose} aria-label={t('close')} className="grid h-11 w-11 place-items-center rounded-full hover:bg-white">
                <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
                </svg>
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function App() {
  const { t } = useT();
  const reduce = useReducedMotion();
  const [state, dispatch] = useBuild();
  const { caseType, qty, quotes, bill } = state;

  const stageRef = useRef<HTMLDivElement>(null);
  const quoteRef = useRef<HTMLButtonElement>(null);
  const [flyers, setFlyers] = useState<Flyer[]>([]);
  const [bump, setBump] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [impactOpen, setImpactOpen] = useState(false);

  const summary = useMemo(() => (caseType ? summarize(caseType, qty) : null), [caseType, qty]);
  const impact = useMemo(() => (caseType && summary ? computeImpact(summary, caseType, bill) : null), [caseType, summary, bill]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 1800);
  }, []);

  const finishSubmit = useCallback(() => {
    setBump((b) => b + 1);
    showToast(t('toastAdded'));
    setTimeout(() => setSummaryOpen(true), reduce ? 0 : 450);
  }, [t, reduce, showToast]);

  const submit = () => {
    if (!summary || summary.items.length === 0) return;
    dispatch({ type: 'addQuote' });
    const s = stageRef.current?.getBoundingClientRect();
    const q = quoteRef.current?.getBoundingClientRect();
    if (reduce || !s || !q) {
      finishSubmit();
      return;
    }
    const n = Math.min(7, Math.max(3, summary.items.length + 2));
    const base = Date.now();
    setFlyers(
      Array.from({ length: n }, (_, i) => ({
        id: base + i,
        sx: s.left + s.width * (0.25 + 0.5 * (i / Math.max(1, n - 1))),
        sy: s.top + s.height * 0.5,
        tx: q.left + q.width / 2 - 8,
        ty: q.top + q.height / 2 - 12,
        delay: i * 0.05,
      })),
    );
    setTimeout(finishSubmit, 750 + n * 50);
  };

  const applyRecommended = () => {
    if (!caseType) return;
    dispatch({ type: 'setQty', qty: recommend(caseType, bill) });
    showToast(t('toastRecommended'));
  };

  const closeSummary = useCallback(() => setSummaryOpen(false), []);
  const closeImpact = useCallback(() => setImpactOpen(false), []);
  const removeFlyer = useCallback((id: number) => setFlyers((f) => f.filter((x) => x.id !== id)), []);
  const backToCases = () => dispatch({ type: 'setCase', caseType: null });

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-line/70 bg-mist/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
          <button type="button" onClick={backToCases} className="flex min-w-0 items-center gap-2.5 rounded-lg">
            <Logo className="h-8 w-8 shrink-0" />
            <span className="hidden truncate font-display text-base font-bold sm:block sm:text-lg">{t('appName')}</span>
            <span className="shrink-0 rounded-full bg-amber-soft px-2 py-0.5 text-xs font-medium text-amber-deep">{t('demo')}</span>
          </button>
          <div className="ml-auto flex items-center gap-2">
            {caseType && (
              <button type="button" onClick={backToCases} className="hidden min-h-[44px] rounded-full px-3 text-sm text-slate hover:text-ink sm:block">
                {t('changeCase')}
              </button>
            )}
            <LangToggle />
            <QuoteButton ref={quoteRef} count={quotes.length} bump={bump} onClick={() => setSummaryOpen(true)} />
          </div>
        </div>
      </header>

      <AnimatePresence mode="wait">
        {!caseType || !summary || !impact ? (
          <motion.div key="choose" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            <CaseSelect onPick={(c) => dispatch({ type: 'setCase', caseType: c })} />
          </motion.div>
        ) : (
          <motion.main
            key={caseType}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="mx-auto max-w-7xl px-4 sm:px-6 lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-8"
          >
            <div className="sticky top-16 z-10 -mx-4 bg-mist px-4 pb-2 pt-3 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex lg:h-[calc(100vh-64px-84px)] lg:flex-col lg:gap-4 lg:px-0 lg:pb-5 lg:pt-5">
              <div className="h-[44vh] min-h-[300px] lg:h-auto lg:min-h-0 lg:flex-1">
                <Stage ref={stageRef} caseType={caseType} summary={summary} impact={impact} />
              </div>
              <CategoryTabs />
            </div>
            <div className="space-y-6 pb-40 pt-4 lg:pt-5">
              <BillInput caseType={caseType} bill={bill} onChange={(b) => dispatch({ type: 'setBill', bill: b })} onRecommend={applyRecommended} />
              <ImpactPanel impact={impact} caseType={caseType} className="hidden lg:block" />
              <div className="flex items-center justify-between gap-3">
                <h1 className="font-display text-2xl font-bold">{t(caseType)}</h1>
                <button
                  type="button"
                  onClick={backToCases}
                  className="min-h-[44px] rounded-full px-3 text-sm text-slate ring-1 ring-line hover:text-ink hover:ring-ink sm:hidden"
                >
                  {t('changeCase')}
                </button>
              </div>
              <ComponentGrid
                caseType={caseType}
                qty={qty}
                kwp={summary.kwp}
                onInc={(id) => dispatch({ type: 'inc', id })}
                onDec={(id) => dispatch({ type: 'dec', id })}
              />
            </div>
          </motion.main>
        )}
      </AnimatePresence>

      {summary && impact && <CheckoutBar summary={summary} impact={impact} onSubmit={submit} onOpenImpact={() => setImpactOpen(true)} />}
      {impact && caseType && (
        <ImpactSheet open={impactOpen} onClose={closeImpact}>
          <ImpactPanel impact={impact} caseType={caseType} />
        </ImpactSheet>
      )}
      <FlyToCart flyers={flyers} onDone={removeFlyer} />
      <Toast message={toast} />
      <AnimatePresence>
        {summaryOpen && (
          <QuoteSummary
            quotes={quotes}
            onClose={closeSummary}
            onStartOver={() => {
              dispatch({ type: 'startOver' });
              setSummaryOpen(false);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
