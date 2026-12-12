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
        <div className="text-sm leading-[1.6] text-zinc-600">{t('noItems')}</div>
      ) : (
        <div className="tnum flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="font-display text-base font-semibold tracking-[-0.02em]">{t('sumSave', { v: formatMoney(Math.round(impact.savingsRm)) })}</span>
          <span className="text-sm text-zinc-600">{t('sumCover', { v: Math.round(impact.coverage * 100) })}</span>
          {impact.usableKwh > 0 && <span className="text-sm text-zinc-600">{t('sumBackup', { v: fmtH(impact.backupBasicH) })}</span>}
        </div>
      )}
      {!empty && (
        <div className="tnum mt-1 flex min-w-0 items-center gap-2 text-sm">
          {priced ? (
            <span>
              <span className="text-zinc-500">{t('estTotal')} </span>
              <span className="whitespace-nowrap font-display font-semibold">
                {CURRENCY} {formatMoney(Math.round(total))}
              </span>
            </span>
          ) : (
            <span className="truncate text-zinc-500">{t('priceTbd')}</span>
          )}
          <span className="shrink-0 whitespace-nowrap font-medium text-amber-deep lg:hidden">{t('seeImpact')} ›</span>
        </div>
      )}
    </>
  );

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-200/80 bg-white">
      <div className="mx-auto flex max-w-workbench items-center gap-3 px-4 py-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:gap-6 sm:px-6">
        <button
          type="button"
          onClick={onOpenImpact}
          disabled={empty}
          className="ui min-h-11 min-w-0 flex-1 rounded-xl px-2 text-left hover:bg-zinc-50 active:bg-zinc-100 disabled:cursor-not-allowed disabled:hover:bg-transparent lg:hidden"
        >
          {info}
        </button>
        <div className="hidden min-w-0 flex-1 lg:block">{info}</div>
        <button
          type="button"
          onClick={onSubmit}
          disabled={empty}
          className="ui min-h-12 shrink-0 rounded-full bg-amber px-4 text-sm font-semibold text-ink hover:bg-amber-bright active:scale-[0.98] active:bg-[#B45309] disabled:cursor-not-allowed disabled:bg-zinc-100 disabled:text-zinc-400 disabled:active:scale-100 sm:px-8 sm:text-base"
        >
          {priced ? t('addToQuote') : t('getQuote')}
        </button>
      </div>
    </div>
  );
}
