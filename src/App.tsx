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
import { WorkbenchSkeleton } from './components/Skeleton';
import { ApplianceChips, LoadSim } from './components/ApplianceRow';
import { Stage } from './components/Stage';
import { Toast } from './components/Toast';
import { LeadGate } from './components/LeadGate';
import type { CaseType } from './config/components';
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
          <div className="absolute inset-0 bg-zinc-950/40" onClick={onClose} aria-hidden="true" />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={t('impactTitle')}
            className="relative max-h-[85vh] w-full overflow-y-auto rounded-t-2xl border border-zinc-200/80 bg-white px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-3"
            initial={{ y: 24 }}
            animate={{ y: 0 }}
            exit={{ y: 24 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
            <div className="mx-auto mb-3 h-1 w-8 rounded-full bg-zinc-200" aria-hidden="true" />
            <div className="flex items-center justify-between gap-3 pb-4">
              <h2 className="font-display text-lg font-semibold tracking-[-0.02em]">{t('impactTitle')}</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label={t('close')}
                className="ui grid h-11 w-11 place-items-center rounded-full text-ink hover:bg-zinc-100 active:bg-zinc-200"
              >
                <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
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
  const [readyCase, setReadyCase] = useState<CaseType | null>(null);
  const [leadDone, setLeadDone] = useState(() => { try { return Boolean(localStorage.getItem('mysynergy-lead')); } catch { return false; } });

  const summary = useMemo(() => (caseType ? summarize(caseType, qty) : null), [caseType, qty]);
  const impact = useMemo(() => (caseType && summary ? computeImpact(summary, caseType, bill) : null), [caseType, summary, bill]);

  useEffect(() => {
    if (!caseType) {
      setReadyCase(null);
      return;
    }
    if (reduce !== false) {
      if (reduce) setReadyCase(caseType);
      return;
    }
    setReadyCase(null);
    const id = window.setTimeout(() => setReadyCase(caseType), 320);
    return () => window.clearTimeout(id);
  }, [caseType, reduce]);

  const booting = Boolean(caseType) && readyCase !== caseType && reduce !== true;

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
    <div className="min-h-screen overflow-x-clip bg-canvas text-ink">
      <header className="sticky top-0 z-20 border-b border-zinc-200/80 bg-canvas">
        <div className="mx-auto flex h-16 max-w-workbench items-center gap-3 px-4 sm:px-6">
          <button
            type="button"
            onClick={backToCases}
            className="ui flex min-h-11 min-w-0 items-center gap-3 rounded-lg pr-2 hover:bg-zinc-100 active:bg-zinc-200/70"
          >
            <Logo className="h-8 w-8 shrink-0" />
            <span className="hidden truncate font-display text-base font-semibold tracking-[-0.02em] sm:block">{t('appName')}</span>
            <span className="shrink-0 rounded-full border border-zinc-200/80 bg-white px-2 py-0.5 text-xs font-medium text-zinc-500">{t('demo')}</span>
          </button>
          <div className="ml-auto flex items-center gap-2">
            {caseType && (
              <button
                type="button"
                onClick={backToCases}
                className="ui hidden min-h-11 items-center rounded-full px-3 text-sm text-zinc-600 hover:bg-zinc-100 hover:text-ink active:bg-zinc-200/70 sm:inline-flex"
              >
                {t('changeCase')}
              </button>
            )}
            <LangToggle />
            <QuoteButton ref={quoteRef} count={quotes.length} bump={bump} onClick={() => setSummaryOpen(true)} />
          </div>
        </div>
      </header>

      {!leadDone ? (
        <LeadGate onDone={() => setLeadDone(true)} />
      ) : (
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
            transition={{ duration: 0.2 }}
            className="mx-auto max-w-workbench px-4 sm:px-6"
          >
            {booting ? (
              <WorkbenchSkeleton />
            ) : (
              <LoadSim impact={impact}>
              <div className="lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:items-start lg:gap-8 xl:gap-12">
                <div className="pt-4 lg:sticky lg:top-16 lg:flex lg:h-[calc(100vh-64px-88px)] lg:flex-col lg:gap-4 lg:self-start lg:pt-8">
                  <div className="lg:min-h-0 lg:flex-1">
                    <Stage ref={stageRef} caseType={caseType} summary={summary} impact={impact} />
                  </div>
                  <div className="hidden lg:block">
                    <CategoryTabs />
                  </div>
                </div>
                <div className="pb-32 lg:pt-8">
                  <div className="sticky top-16 z-10 -mx-4 mb-4 border-b border-zinc-200/80 bg-canvas px-4 py-2 lg:hidden">
                    <CategoryTabs />
                  </div>
                  <div className="mb-6 lg:hidden">
                    <ApplianceChips />
                  </div>
                  <BillInput caseType={caseType} bill={bill} onChange={(b) => dispatch({ type: 'setBill', bill: b })} onRecommend={applyRecommended} />
                  <div className="my-8 hidden border-t border-zinc-200/80 lg:block" />
                  <ImpactPanel impact={impact} caseType={caseType} className="hidden lg:block" />
                  <div className="my-8 border-t border-zinc-200/80" />
                  <div className="mb-6 flex items-end justify-between gap-4">
                    <h1 className="font-display text-2xl font-semibold tracking-[-0.02em]">{t(caseType)}</h1>
                    <button
                      type="button"
                      onClick={backToCases}
                      className="ui min-h-11 shrink-0 rounded-full border border-zinc-200/80 bg-white px-4 text-sm text-zinc-600 hover:border-zinc-300 hover:text-ink active:bg-zinc-50 sm:hidden"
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
              </div>
              </LoadSim>
            )}
          </motion.main>
        )}
      </AnimatePresence>
      )}

      {leadDone && summary && impact && !booting && <CheckoutBar summary={summary} impact={impact} onSubmit={submit} onOpenImpact={() => setImpactOpen(true)} />}
      {impact && caseType && !booting && (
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
            selectionEmpty={!summary || summary.items.length === 0}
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
