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
  solar: 'bg-amber text-ink',
  battery: 'bg-[#3A63B8] text-white',
  grid: 'bg-line text-slate',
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
    <section className={`rounded-[22px] bg-white p-4 ring-1 ring-line sm:p-5 ${className}`} aria-labelledby="day-title">
      <h2 id="day-title" className="font-display text-lg font-bold">
        {t('dayTitle')}
      </h2>
      <div className="mt-3">
        <div className="flex h-9 overflow-hidden rounded-xl" role="img" aria-label={sentence}>
          {impact.segments.map((s, i) => {
            const pct = ((s.to - s.from) / 24) * 100;
            return (
              <motion.div
                key={`${s.kind}-${i}`}
                className={`flex items-center justify-center overflow-hidden whitespace-nowrap text-xs font-medium ${SEG_STYLE[s.kind]} ${i > 0 ? 'border-l-2 border-white' : ''}`}
                initial={false}
                animate={{ width: `${pct}%` }}
                transition={{ type: 'spring', stiffness: 160, damping: 24 }}
              >
                {pct > 11 && t(SEG_KEY[s.kind])}
              </motion.div>
            );
          })}
        </div>
        <div className="tnum relative mt-1 h-4 text-xs text-slate">
          {[0, 6, 12, 18, 24].map((h) => (
            <span key={h} className="absolute -translate-x-1/2 first:translate-x-0 last:-translate-x-full" style={{ left: `${(h / 24) * 100}%` }}>
              {fmtTime(h)}
            </span>
          ))}
        </div>
      </div>
      <p className="mt-2 text-sm leading-relaxed">
        {sentence} {partial && <span className="text-slate">{partial}</span>}
      </p>

      <div className="mt-4 border-t border-line pt-3">
        <h3 className="text-sm font-medium">{t('backupTitle')}</h3>
        {impact.usableKwh > 0 ? (
          <dl className="tnum mt-2 grid gap-1.5 text-sm">
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-slate">{t(`backupBasic_${caseType}` as DictKey)}</dt>
              <dd className="shrink-0 font-display font-bold">{fmtH(impact.backupBasicH)}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-slate">{t(`backupHeavy_${caseType}` as DictKey)}</dt>
              <dd className="shrink-0 font-display font-bold">{fmtH(impact.backupHeavyH)}</dd>
            </div>
          </dl>
        ) : (
          <p className="mt-1 text-sm text-slate">{t('backupNone')}</p>
        )}
      </div>

      <details className="group mt-3 border-t border-line pt-3 text-sm">
        <summary className="flex min-h-[32px] cursor-pointer list-none items-center justify-between gap-2 font-medium [&::-webkit-details-marker]:hidden">
          {t('howTitle')}
          <svg viewBox="0 0 20 20" className="h-4 w-4 text-slate transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M5 8l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </summary>
        <ul className="tnum mt-2 list-disc space-y-1 pl-5 leading-relaxed text-slate">
          <li>{t('howTariff', { v: IMPACT[caseType].tariff.toFixed(2) })}</li>
          <li>{t('howSun', { v: PEAK_SUN_HOURS })}</li>
          <li>{t('howDerate', { v: Math.round(PEAK_DERATE * 100) })}</li>
          <li>{t('howDay', { v: Math.round(IMPACT[caseType].dayShare * 100) })}</li>
          <li>{t('howBattery', { v: Math.round(BATTERY_USABLE * 100) })}</li>
        </ul>
        <p className="mt-2 text-xs leading-relaxed text-slate">{t('howNote')}</p>
      </details>
    </section>
  );
}
