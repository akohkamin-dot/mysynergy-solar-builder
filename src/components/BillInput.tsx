import { IMPACT, type CaseType } from '../config/components';
import { useT } from '../i18n/LanguageContext';
import { formatMoney } from '../lib/calc';

interface Props {
  caseType: CaseType;
  bill: number;
  onChange: (bill: number) => void;
  onRecommend: () => void;
}

export function BillInput({ caseType, bill, onChange, onRecommend }: Props) {
  const { t } = useT();
  const cfg = IMPACT[caseType];
  const [min, max] = cfg.billRange;
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v)));
  const pct = ((bill - min) / (max - min)) * 100;

  return (
    <section aria-labelledby="bill-q">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h2 id="bill-q" className="font-display text-lg font-semibold tracking-[-0.02em]">
            {t('billQ')}
          </h2>
          <p className="tnum mt-2 text-sm leading-[1.6] text-zinc-600">{t('billNote', { tariff: cfg.tariff.toFixed(2), kwh: formatMoney(Math.round(bill / cfg.tariff)) })}</p>
        </div>
        <label className="ui tnum flex min-h-11 items-baseline gap-2 rounded-xl border border-zinc-200/80 bg-white px-3 hover:border-zinc-300 focus-within:border-ink focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink">
          <span className="text-sm text-zinc-500">RM</span>
          <input
            id="monthly-bill"
            type="number"
            inputMode="numeric"
            aria-label={t('billLabel')}
            min={min}
            max={max}
            step={cfg.billStep}
            value={bill}
            onChange={(e) => onChange(Number(e.target.value) || 0)}
            onBlur={(e) => onChange(clamp(Number(e.target.value) || min))}
            className="tnum bg-transparent text-right font-display text-2xl font-semibold tracking-[-0.02em] outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
            style={{ width: `${Math.max(3, String(bill).length) + 0.6}ch` }}
          />
        </label>
      </div>
      <input
        id="monthly-bill-range"
        type="range"
        aria-label={t('billLabel')}
        min={min}
        max={max}
        step={cfg.billStep}
        value={clamp(bill)}
        onChange={(e) => onChange(Number(e.target.value))}
        className="bill-range mt-2 w-full"
        style={{ ['--pct' as string]: `${pct}%` }}
      />
      <div className="mt-2 flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={onRecommend}
          className="ui min-h-11 scroll-mt-[30rem] scroll-mb-28 rounded-full bg-amber px-6 text-sm font-semibold text-ink hover:bg-amber-bright active:scale-[0.98] active:bg-[#B45309]"
        >
          {t('recommend')}
        </button>
        <p className="min-w-0 flex-1 text-sm leading-[1.6] text-zinc-600">{t('recommendHint')}</p>
      </div>
    </section>
  );
}
