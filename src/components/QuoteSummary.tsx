import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { CURRENCY, PEAK_SUN_HOURS } from '../config/components';
import { useT } from '../i18n/LanguageContext';
import { formatMoney, round, summarize } from '../lib/calc';
import { computeImpact } from '../lib/impact';
import { useFmtHours } from './ImpactPanel';
import type { QuoteEntry } from '../state/useBuild';

interface Props {
  quotes: QuoteEntry[];
  onClose: () => void;
  onStartOver: () => void;
}

export function QuoteSummary({ quotes, onClose, onStartOver }: Props) {
  const { t, l } = useT();
  const [copied, setCopied] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const fmtH = useFmtHours();

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const describe = (q: QuoteEntry) => {
    const s = summarize(q.caseType, q.qty);
    const im = computeImpact(s, q.caseType, q.bill);
    const lines = [
      `${t('configN', { n: q.id })} — ${t(q.caseType)}`,
      `${round(s.kwp, 2)} kWp, ${round(s.dailyKwh, 1)} ${t('unitDay')}${s.batteryKwh ? `, ${s.batteryKwh} kWh` : ''}`,
      `${t('sumSave', { v: formatMoney(Math.round(im.savingsRm)) })} (${t('sumCover', { v: Math.round(im.coverage * 100) })}, ${t('estimate')})`,
      ...(im.usableKwh > 0 ? [`${t('kpiBackup')}: ${fmtH(im.backupBasicH)}`] : []),
      ...s.items.map((i) => `• ${l(i.comp.name)} × ${i.qty}${i.subtotal !== null ? ` — ${CURRENCY} ${formatMoney(i.subtotal)}` : ''}`),
      `${t('total')}: ${s.total !== null ? `${CURRENCY} ${formatMoney(s.total)}` : t('priceTbd')}`,
    ];
    return lines.join('\n');
  };

  const copy = async () => {
    if (!quotes[0]) return;
    try {
      await navigator.clipboard.writeText(describe(quotes[0]));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked — ignore */
    }
  };

  return (
    <motion.div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="absolute inset-0 bg-ink/60" onClick={onClose} aria-hidden="true" />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="summary-title"
        className="relative flex max-h-[88vh] w-full max-w-xl flex-col rounded-t-[26px] bg-white sm:rounded-[26px]"
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 380, damping: 34 }}
      >
        <div className="flex items-center justify-between gap-4 px-5 pb-3 pt-5 sm:px-7 sm:pt-7">
          <h2 id="summary-title" className="font-display text-2xl font-bold">
            {quotes.length ? t('summaryTitle') : t('quote')}
          </h2>
          <button ref={closeRef} type="button" onClick={onClose} aria-label={t('close')} className="grid h-11 w-11 place-items-center rounded-full hover:bg-mist">
            <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 pb-4 sm:px-7">
          {quotes.length === 0 && <p className="text-slate">{t('quoteEmpty')}</p>}
          {quotes.map((q, idx) => {
            const s = summarize(q.caseType, q.qty);
            const im = computeImpact(s, q.caseType, q.bill);
            return (
              <article key={q.id} className={idx > 0 ? 'border-t border-line pt-6 opacity-80' : ''}>
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-medium">
                    {t('configN', { n: q.id })} <span className="text-slate">{t(q.caseType)}</span>
                  </h3>
                </div>
                <div className="tnum mt-3 grid grid-cols-3 gap-2 rounded-2xl bg-navy p-4 text-white">
                  <div>
                    <div className="text-xs text-white/55">{t('statKwp')}</div>
                    <div className="font-display text-xl font-bold">{round(s.kwp, 2).toFixed(2)}<span className="ml-1 text-xs font-normal text-white/55">kWp</span></div>
                  </div>
                  <div>
                    <div className="text-xs text-white/55">{t('statDaily')}</div>
                    <div className="font-display text-xl font-bold">{round(s.dailyKwh, 1).toFixed(1)}<span className="ml-1 text-xs font-normal text-white/55">kWh</span></div>
                  </div>
                  <div>
                    <div className="text-xs text-white/55">{t('statBattery')}</div>
                    <div className="font-display text-xl font-bold">{s.batteryKwh}<span className="ml-1 text-xs font-normal text-white/55">kWh</span></div>
                  </div>
                </div>
                <ul className="tnum mt-3 space-y-1 text-sm">
                  <li>
                    <span className="font-display font-bold text-amber-deep">{t('sumSave', { v: formatMoney(Math.round(im.savingsRm)) })}</span>{' '}
                    <span className="text-slate">
                      {t('sumCover', { v: Math.round(im.coverage * 100) })} ({t('estimate')})
                    </span>
                  </li>
                  {im.usableKwh > 0 && (
                    <li className="text-slate">
                      {t('kpiBackup')}: <span className="font-medium text-ink">{fmtH(im.backupBasicH)}</span>
                    </li>
                  )}
                </ul>
                <table className="tnum mt-4 w-full text-sm">
                  <thead>
                    <tr className="text-left text-slate">
                      <th className="pb-2 font-normal">{t('colItem')}</th>
                      <th className="pb-2 text-right font-normal">{t('colQty')}</th>
                      <th className="pb-2 text-right font-normal">{t('colPrice')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {s.items.map((i) => (
                      <tr key={i.comp.id} className="border-t border-line">
                        <td className="py-2 pr-2">{l(i.comp.name)}</td>
                        <td className="whitespace-nowrap py-2 text-right">
                          {i.qty} {l(i.comp.unit)}
                        </td>
                        <td className="whitespace-nowrap py-2 pl-3 text-right text-slate">
                          {i.subtotal !== null ? `${CURRENCY} ${formatMoney(i.subtotal)}` : t('priceTbd')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-ink">
                      <td className="pt-3 font-medium" colSpan={2}>
                        {t('total')}
                      </td>
                      <td className="whitespace-nowrap pt-3 text-right font-display text-base font-bold">
                        {s.total !== null ? `${CURRENCY} ${formatMoney(s.total)}` : t('priceTbd')}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </article>
            );
          })}
          {quotes.length > 0 && (
            <p className="text-xs leading-relaxed text-slate">
              {t('summaryNote')} ({PEAK_SUN_HOURS} h/day)
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2 border-t border-line px-5 py-4 pb-[max(16px,env(safe-area-inset-bottom))] sm:px-7">
          {quotes.length > 0 && (
            <button type="button" onClick={copy} className="min-h-[44px] rounded-full bg-ink px-5 text-sm font-medium text-white hover:bg-navy">
              {copied ? t('copied') : t('copy')}
            </button>
          )}
          <button type="button" onClick={onClose} className="min-h-[44px] rounded-full px-5 text-sm font-medium ring-1 ring-line hover:ring-ink">
            {t('keepEditing')}
          </button>
          {quotes.length > 0 && (
            <button type="button" onClick={onStartOver} className="ml-auto min-h-[44px] rounded-full px-4 text-sm text-slate hover:text-ink">
              {t('startOver')}
            </button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
