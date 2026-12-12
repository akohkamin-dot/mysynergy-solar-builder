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
        className="-my-1 grid h-8 w-8 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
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
            className="absolute left-0 top-7 z-20 w-60 rounded-xl bg-white p-3 text-xs leading-relaxed text-ink shadow-xl"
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
    <div ref={ref} className="relative flex h-full flex-col overflow-hidden rounded-[26px] bg-gradient-to-b from-ink via-navy to-dusk text-white">
      {/* 白話 KPI / plain-language KPIs */}
      <div className="relative z-10 grid grid-cols-[minmax(0,1fr)_auto] gap-4 px-4 pb-1 pt-4 sm:px-6 sm:pt-5" aria-live="polite">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-white/60 sm:text-sm">
            {t('kpiSave')}
            <span className="rounded-md bg-white/10 px-1.5 py-px text-xs text-white/70">{t('estimate')}</span>
          </div>
          <div className="tnum mt-0.5 font-display text-[34px] font-bold leading-none text-amber sm:text-5xl">RM {formatMoney(Math.round(savings))}</div>
          <div className="tnum mt-1.5 flex items-center gap-0.5 text-xs leading-tight text-white/55 sm:text-xs">
            <span>{t('sizeLine', { kwp: round(summary.kwp, 2).toFixed(2), kwh: summary.dailyKwh >= 100 ? formatMoney(Math.round(summary.dailyKwh)) : round(summary.dailyKwh, 1) })}</span>
            <KwpInfo />
          </div>
        </div>
        <div className="tnum w-[112px] space-y-2.5 sm:w-[150px]">
          <div>
            <div className="flex items-baseline justify-between text-xs text-white/60 sm:text-xs">
              <span>{t('kpiCover')}</span>
              <span className="font-display text-base font-bold text-white sm:text-lg">{Math.round(coverage)}%</span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
              <motion.div className="h-full w-full origin-left rounded-full bg-amber" initial={false} animate={{ scaleX: impact.coverage }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
            </div>
          </div>
          <div>
            <div className="text-xs text-white/60 sm:text-xs">{t('kpiBackup')}</div>
            {impact.usableKwh > 0 ? (
              <div className="font-display text-base font-bold sm:text-lg">{fmtH(impact.backupBasicH)}</div>
            ) : (
              <div className="text-xs text-white/60">{t('kpiBackupNone')}</div>
            )}
          </div>
        </div>
      </div>

      {/* 場景 / scene */}
      <div className="relative min-h-0 flex-1 px-2">
        <Scene caseType={caseType} summary={summary} intensity={intensity} />
        {summary.kwp === 0 && (
          <p className="pointer-events-none absolute inset-x-0 top-[38%] mx-auto max-w-[24ch] text-center text-sm leading-snug text-white/75">{t('emptyStage')}</p>
        )}
        <AnimatePresence>
          {warning && (
            <motion.div
              key={warning.kind}
              role="status"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="absolute inset-x-4 top-1 z-10 mx-auto max-w-md rounded-xl bg-amber-soft px-3 py-2 text-[12.5px] leading-snug text-ink"
            >
              {warningText(warning, t)}
            </motion.div>
          )}
        </AnimatePresence>
        {caseType === 'commercial' && (
          <div className="pointer-events-none absolute bottom-1 left-4 text-xs text-white/60">{t('tileNote', { n: CASE_TYPES.commercial.panelsPerTile })}</div>
        )}
      </div>

      <ApplianceRow impact={impact} />
      <GainPops pops={pops} onDone={drop} />
    </div>
  );
});
