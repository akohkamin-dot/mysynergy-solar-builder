import { motion } from 'framer-motion';
import { BATTERY_USABLE, IMPACT, PEAK_DERATE, PEAK_SUN_HOURS, type CaseType } from '../config/components';
import type { DictKey } from '../i18n/dict';
import { useT } from '../i18n/LanguageContext';
import { round } from '../lib/calc';
import { fmtTime, type Impact } from '../lib/impact';

/** 小時 → 「9.5 小時」或「2.6 天」/ hours to a friendly string */
export function useFmtHours() {
  const { t } = useT();
  return (h: number) => (h >= 48 ? t('days', { v: round(h / 24, 1) }) : t('hours', { v: h >= 10 ? Math.round(h) : round(h, 1) }));
}

const SEG_STYLE = {
  solar: 'bg-amber-bright text-ink',
  battery: 'bg-zinc-800 text-white',
  grid: 'bg-zinc-200 text-zinc-600',
} as const;
const SEG_KEY: Record<keyof typeof SEG_STYLE, DictKey> = { solar: 'segSolar', battery: 'segBattery', grid: 'segGrid' };

export function ImpactPanel({ impact, caseType, className = '' }: { impact: Impact; caseType: CaseType; className?: string }) {
  const { t } = useT();
  const fmtH = useFmtHours();

  let sentence: string;
  if (!impact.hasSolar) sentence = t('dayNone');
  else if (impact.batteryHours <= 0.05) sentence = t('dayNoBattery');
  else if (impact.batteryHours >= 13.9) sentence = t('dayAllNight');
  else sentence = t('dayBattery', { time: fmtTime(impact.batteryEnd) });
  const partial = impact.hasSolar && impact.solarDayShare < 0.99 ? t('dayPartial', { pct: Math.round(impact.solarDayShare * 100) }) : null;

  return (
    <section className={className} aria-labelledby="day-title">
      <h2 id="day-title" className="font-display text-lg font-semibold tracking-[-0.02em]">
        {t('dayTitle')}
      </h2>
      <div className="mt-4">
        <div className="flex h-8 overflow-hidden rounded-lg" role="img" aria-label={sentence}>
          {impact.segments.map((s, i) => {
            const pct = ((s.to - s.from) / 24) * 100;
            return (
              <motion.div
                key={`${s.kind}-${i}`}
                className={`tnum flex items-center justify-center overflow-hidden whitespace-nowrap text-xs font-medium ${SEG_STYLE[s.kind]} ${i > 0 ? 'border-l border-white' : ''}`}
                initial={false}
                animate={{ width: `${pct}%` }}
                transition={{ type: 'spring', stiffness: 160, damping: 24 }}
              >
                {pct > 11 && t(SEG_KEY[s.kind])}
              </motion.div>
            );
          })}
        </div>
        <div className="tnum relative mt-2 h-4 text-xs text-zinc-500">
          {[0, 6, 12, 18, 24].map((h) => (
            <span key={h} className="absolute -translate-x-1/2 first:translate-x-0 last:-translate-x-full" style={{ left: `${(h / 24) * 100}%` }}>
              {fmtTime(h)}
            </span>
          ))}
        </div>
      </div>
      <p className="mt-4 text-sm leading-[1.6]">
        {sentence} {partial && <span className="text-zinc-600">{partial}</span>}
      </p>

      <div className="mt-6 border-t border-zinc-200/80 pt-6">
        <h3 className="text-sm font-semibold tracking-[-0.02em]">{t('backupTitle')}</h3>
        {impact.usableKwh > 0 ? (
          <dl className="tnum mt-3 grid gap-2 text-sm">
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-zinc-600">{t(`backupBasic_${caseType}` as DictKey)}</dt>
              <dd className="shrink-0 font-display font-semibold">{fmtH(impact.backupBasicH)}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-zinc-600">{t(`backupHeavy_${caseType}` as DictKey)}</dt>
              <dd className="shrink-0 font-display font-semibold">{fmtH(impact.backupHeavyH)}</dd>
            </div>
          </dl>
        ) : (
          <p className="mt-2 text-sm leading-[1.6] text-zinc-600">{t('backupNone')}</p>
        )}
      </div>

      <details className="group mt-6 border-t border-zinc-200/80 pt-4 text-sm">
        <summary className="ui flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-lg font-medium hover:text-ink [&::-webkit-details-marker]:hidden">
          {t('howTitle')}
          <svg viewBox="0 0 20 20" className="h-4 w-4 text-zinc-500 transition-transform duration-200 ease-out group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
            <path d="M5 8l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </summary>
        <ul className="tnum mt-2 list-disc space-y-2 pl-5 leading-[1.6] text-zinc-600">
          <li>{t('howTariff', { v: IMPACT[caseType].tariff.toFixed(2) })}</li>
          <li>{t('howSun', { v: PEAK_SUN_HOURS })}</li>
          <li>{t('howDerate', { v: Math.round(PEAK_DERATE * 100) })}</li>
          <li>{t('howDay', { v: Math.round(IMPACT[caseType].dayShare * 100) })}</li>
          <li>{t('howBattery', { v: Math.round(BATTERY_USABLE * 100) })}</li>
        </ul>
        <p className="mt-3 text-xs leading-[1.6] text-zinc-500">{t('howNote')}</p>
      </details>
    </section>
  );
}
