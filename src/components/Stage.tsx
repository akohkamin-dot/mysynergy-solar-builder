import { AnimatePresence, motion } from 'framer-motion';
import { forwardRef, useCallback, useEffect, useRef, useState } from 'react';
import { CASE_TYPES, PEAK_DERATE, type CaseType } from '../config/components';
import { useT } from '../i18n/LanguageContext';
import { formatMoney, round, type Gain, type Summary, type Warning } from '../lib/calc';
import type { Impact } from '../lib/impact';
import { useCountUp } from '../lib/useCountUp';
import { ApplianceRow } from './ApplianceRow';
import { GainPops, type Pop } from './GainPop';
import { useFmtHours } from './ImpactPanel';
import { Scene } from './Scene';

interface Props {
  caseType: CaseType;
  summary: Summary;
  impact: Impact;
}

/** 數值增減時在舞台上冒出「+0.47 kW」/ spawn "+0.47 kW" pops on the stage when totals change */
function useStagePops(summary: Summary) {
  const prev = useRef(summary);
  const [pops, setPops] = useState<Pop[]>([]);
  useEffect(() => {
    const p = prev.current;
    prev.current = summary;
    const list: Gain[] = [];
    const dPeak = (summary.kwp - p.kwp) * PEAK_DERATE;
    const dOut = summary.inverterKw - p.inverterKw;
    const dStore = summary.batteryKwh - p.batteryKwh;
    if (Math.abs(dPeak) > 1e-6) list.push({ kind: 'peak', value: dPeak });
    if (Math.abs(dOut) > 1e-6) list.push({ kind: 'output', value: dOut });
    if (Math.abs(dStore) > 1e-6) list.push({ kind: 'store', value: dStore });
    if (!list.length || list.length > 2) return; // 一次換很多（例如「幫我配一套」）就不冒 / skip bulk changes
    const base = Date.now();
    setPops((ps) => [...ps.slice(-4), ...list.map((g, i) => ({ ...g, id: base + i + Math.random(), offset: i }))]);
  }, [summary]);
  const drop = useCallback((id: number) => setPops((ps) => ps.filter((x) => x.id !== id)), []);
  return { pops, drop };
}

function warningText(w: Warning, t: ReturnType<typeof useT>['t']) {
  if (w.kind === 'noInverter') return t('warnNoInverter');
  if (w.kind === 'oversize') return t('warnOversize');
  return t('warnRange', { kwp: w.kwp, min: w.min, max: w.max });
}

function AlertIcon() {
  return (
    <svg viewBox="0 0 20 20" className="mt-0.5 h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <circle cx="10" cy="10" r="7.25" />
      <path d="M10 6.5v4.25M10 13.6v.01" strokeLinecap="round" />
    </svg>
  );
}

function KwpInfo() {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  return (
    <span className="relative inline-flex">
      <button
        type="button"
        aria-label={t('kwpInfoLabel')}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setOpen(false)}
        className="ui -my-3 grid h-11 w-11 place-items-center rounded-full text-zinc-500 hover:bg-zinc-100 hover:text-ink active:bg-zinc-200"
      >
        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <circle cx="10" cy="10" r="7.5" />
          <path d="M10 9v4.5M10 6.5v.01" strokeLinecap="round" />
        </svg>
      </button>
      <AnimatePresence>
        {open && (
          <motion.span
            role="tooltip"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="absolute left-0 top-8 z-20 w-60 rounded-xl border border-zinc-200/80 bg-white p-3 text-xs leading-[1.6] text-ink"
          >
            {t('kwpInfo')}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

export const Stage = forwardRef<HTMLDivElement, Props>(function Stage({ caseType, summary, impact }, ref) {
  const { t } = useT();
  const fmtH = useFmtHours();
  const savings = useCountUp(impact.savingsRm, 0.7);
  const coverage = useCountUp(impact.coverage * 100, 0.7);
  const [, max] = CASE_TYPES[caseType].kwpRange;
  const intensity = Math.min(1, summary.kwp / max);
  const warning = summary.warnings[0];
  const { pops, drop } = useStagePops(summary);

  return (
    <div ref={ref} className="relative flex h-auto min-h-0 flex-col overflow-hidden rounded-2xl border border-zinc-200/80 bg-white text-ink lg:h-full">
      <div className="tnum flex items-start justify-between gap-2 px-4 pt-3 text-xs leading-[1.6] text-zinc-500 lg:hidden">
        <span className="min-w-0">{t('sizeLine', { kwp: round(summary.kwp, 2).toFixed(2), kwh: summary.dailyKwh >= 100 ? formatMoney(Math.round(summary.dailyKwh)) : round(summary.dailyKwh, 1) })}</span>
        <span className="shrink-0"><KwpInfo /></span>
      </div>
      <div className="relative z-10 hidden grid-cols-[minmax(0,1fr)_auto] gap-3 px-4 pb-1 pt-3 sm:gap-4 sm:px-6 sm:pb-2 sm:pt-6 lg:grid" aria-live="polite">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-zinc-500 sm:text-sm">
            {t('kpiSave')}
            <span className="rounded-md border border-zinc-200/80 px-1.5 py-px text-xs text-zinc-500">{t('estimate')}</span>
          </div>
          <div className="tnum mt-2 font-display text-[32px] font-semibold leading-none tracking-[-0.02em] text-amber sm:text-5xl">
            RM {formatMoney(Math.round(savings))}
          </div>
          <div className="tnum mt-2 flex items-center gap-1 text-xs leading-[1.6] text-zinc-500">
            <span>{t('sizeLine', { kwp: round(summary.kwp, 2).toFixed(2), kwh: summary.dailyKwh >= 100 ? formatMoney(Math.round(summary.dailyKwh)) : round(summary.dailyKwh, 1) })}</span>
            <KwpInfo />
          </div>
        </div>
        <div className="tnum w-28 space-y-3 sm:w-36">
          <div>
            <div className="flex items-baseline justify-between gap-2 text-xs text-zinc-500">
              <span>{t('kpiCover')}</span>
              <span className="font-display text-base font-semibold tracking-[-0.02em] text-ink">{Math.round(coverage)}%</span>
            </div>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-zinc-100">
              <motion.div className="h-full w-full origin-left rounded-full bg-amber" initial={false} animate={{ scaleX: impact.coverage }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
            </div>
          </div>
          <div>
            <div className="text-xs text-zinc-500">{t('kpiBackup')}</div>
            {impact.usableKwh > 0 ? (
              <div className="font-display text-base font-semibold tracking-[-0.02em]">{fmtH(impact.backupBasicH)}</div>
            ) : (
              <div className="text-xs text-zinc-500">{t('kpiBackupNone')}</div>
            )}
          </div>
        </div>
      </div>

      <div className="relative h-[112px] overflow-hidden px-2 lg:h-full lg:min-h-0">
        <Scene caseType={caseType} summary={summary} intensity={intensity} />
        {summary.kwp === 0 && (
          <p className="pointer-events-none absolute inset-x-6 top-[34%] mx-auto max-w-[28ch] rounded-xl border border-zinc-200/80 bg-white/90 px-3 py-2 text-center text-sm leading-[1.6] text-zinc-600">
            {t('emptyStage')}
          </p>
        )}
        <AnimatePresence>
          {warning && (
            <motion.div
              key={warning.kind}
              role="status"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="absolute inset-x-4 top-2 z-10 mx-auto flex max-w-md items-start gap-2 rounded-xl border border-amber-line bg-amber-soft px-3 py-2 text-xs leading-[1.6] text-amber-deep sm:text-sm"
            >
              <AlertIcon />
              <span>{warningText(warning, t)}</span>
            </motion.div>
          )}
        </AnimatePresence>
        {caseType === 'commercial' && (
          <div className="tnum pointer-events-none absolute bottom-1 left-4 text-xs text-zinc-500">{t('tileNote', { n: CASE_TYPES.commercial.panelsPerTile })}</div>
        )}
      </div>

      <ApplianceRow />
      <GainPops pops={pops} onDone={drop} />
    </div>
  );
});
