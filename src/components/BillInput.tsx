import { motion } from 'framer-motion';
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
    <section className="rounded-[22px] bg-white p-4 ring-1 ring-line sm:p-5" aria-labelledby="bill-q">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 id="bill-q" className="font-display text-lg font-bold leading-snug">
            {t('billQ')}
          </h2>
          <p className="tnum mt-1 text-xs text-slate">{t('billNote', { tariff: cfg.tariff.toFixed(2), kwh: formatMoney(Math.round(bill / cfg.tariff)) })}</p>
        </div>
        <label className="tnum flex items-baseline gap-1 rounded-xl bg-mist px-3 py-1.5 font-display text-2xl font-bold focus-within:ring-2 focus-within:ring-amber">
          <span className="text-base text-slate">RM</span>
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
            className="w-[5.5ch] bg-transparent text-right outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
            style={{ width: `${Math.max(3, String(bill).length) + 0.5}ch` }}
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
        className="bill-range mt-4 w-full"
        style={{ ['--pct' as string]: `${pct}%` }}
      />
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <motion.button
          type="button"
          onClick={onRecommend}
          whileTap={{ scale: 0.96 }}
          className="min-h-[44px] rounded-full bg-ink px-5 font-display text-sm font-bold text-white hover:bg-navy"
        >
          {t('recommend')}
        </motion.button>
        <span className="min-w-0 flex-1 text-xs leading-snug text-slate">{t('recommendHint')}</span>
      </div>
    </section>
  );
}
