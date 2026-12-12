import { motion } from 'framer-motion';
import { CURRENCY } from '../config/components';
import { useT } from '../i18n/LanguageContext';
import { formatMoney, type Summary } from '../lib/calc';
import type { Impact } from '../lib/impact';
import { useCountUp } from '../lib/useCountUp';
import { useFmtHours } from './ImpactPanel';

interface Props {
  summary: Summary;
  impact: Impact;
  onSubmit: () => void;
  onOpenImpact: () => void;
}

export function CheckoutBar({ summary, impact, onSubmit, onOpenImpact }: Props) {
  const { t } = useT();
  const fmtH = useFmtHours();
  const total = useCountUp(summary.total ?? 0, 0.8);
  const empty = summary.items.length === 0;
  const priced = summary.total !== null;

  const info = (
    <>
      {empty ? (
        <div className="text-sm text-slate">{t('noItems')}</div>
      ) : (
        <div className="tnum flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <span className="font-display text-base font-bold sm:text-lg">{t('sumSave', { v: formatMoney(Math.round(impact.savingsRm)) })}</span>
          <span className="text-[13px] text-slate">{t('sumCover', { v: Math.round(impact.coverage * 100) })}</span>
          {impact.usableKwh > 0 && <span className="text-[13px] text-slate">{t('sumBackup', { v: fmtH(impact.backupBasicH) })}</span>}
        </div>
      )}
      {!empty && (
        <div className="tnum mt-0.5 flex min-w-0 items-center gap-2 text-[13px]">
          {priced ? (
            <span>
              <span className="text-slate">{t('estTotal')} </span>
              <span className="whitespace-nowrap font-display font-bold">
                {CURRENCY} {formatMoney(Math.round(total))}
              </span>
            </span>
          ) : (
            <span className="truncate text-slate">{t('priceTbd')}</span>
          )}
          <span className="shrink-0 whitespace-nowrap font-medium text-amber-deep lg:hidden">{t('seeImpact')} ›</span>
        </div>
      )}
    </>
  );

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:gap-6 sm:px-6">
        <button type="button" onClick={onOpenImpact} disabled={empty} className="min-w-0 flex-1 rounded-lg text-left lg:hidden">
          {info}
        </button>
        <div className="hidden min-w-0 flex-1 lg:block">{info}</div>
        <motion.button
          type="button"
          onClick={onSubmit}
          disabled={empty}
          whileTap={empty ? undefined : { scale: 0.96 }}
          className="min-h-[48px] max-w-[46%] shrink-0 rounded-full bg-amber px-4 font-display text-sm font-bold leading-tight sm:max-w-none sm:px-8 sm:text-base text-ink transition-opacity hover:bg-[#F7B13F] disabled:cursor-not-allowed disabled:opacity-40 sm:px-8"
        >
          {priced ? t('addToQuote') : t('getQuote')}
        </motion.button>
      </div>
    </div>
  );
}
