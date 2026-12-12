import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useState } from 'react';
import { CURRENCY, type SolarComponent } from '../config/components';
import { useT } from '../i18n/LanguageContext';
import { formatMoney, gainPerTap } from '../lib/calc';
import { GainPops, useGainText, type Pop } from './GainPop';

interface Props {
  comp: SolarComponent;
  qty: number;
  onInc: () => void;
  onDec: () => void;
  badge?: string;
  extraChip?: string;
}

function StepButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled: boolean; children: React.ReactNode }) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      whileTap={disabled ? undefined : { scale: 0.88 }}
      className="grid h-11 w-11 place-items-center rounded-full text-xl font-medium transition-colors disabled:opacity-30 enabled:hover:bg-mist"
    >
      {children}
    </motion.button>
  );
}

export function ComponentCard({ comp, qty, onInc, onDec, badge, extraChip }: Props) {
  const { t, l } = useT();
  const name = l(comp.name);
  const selected = qty > 0;
  const gains = gainPerTap(comp);
  const gainText = useGainText();
  const [pops, setPops] = useState<Pop[]>([]);
  const dropPop = useCallback((id: number) => setPops((ps) => ps.filter((p) => p.id !== id)), []);
  const spawn = (sign: 1 | -1) => {
    if (!gains[0]) return;
    const base = Date.now();
    setPops((ps) => [...ps.slice(-3), { ...gains[0], value: gains[0].value * sign, id: base + Math.random(), offset: 0 }]);
  };
  const inc = () => {
    if (qty >= comp.maxQty) return;
    spawn(1);
    onInc();
  };
  const dec = () => {
    if (qty === 0) return;
    spawn(-1);
    onDec();
  };
  return (
    <div
      className={`flex items-center gap-3 rounded-2xl bg-white p-3 pl-4 transition-shadow sm:p-4 sm:pl-5 ${
        selected ? 'ring-2 ring-amber' : 'ring-1 ring-line'
      }`}
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-medium leading-snug">{name}</span>
          {badge && <span className="rounded-full bg-ink px-2 py-0.5 text-xs font-medium text-amber">{badge}</span>}
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <span className="rounded-md bg-mist px-2 py-0.5 text-[13px] text-ink/80">{l(comp.specLabel)}</span>
          <span className="tnum text-slate">
            {comp.price === null ? (
              t('priceTbd')
            ) : (
              <>
                {CURRENCY} {formatMoney(comp.price)} <span className="text-slate">{t('perUnit', { unit: l(comp.unit) })}</span>
              </>
            )}
          </span>
        </div>
        {gains.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
            <span className="text-slate">{t('gainEach', { n: comp.step ?? 1, unit: l(comp.unit) })}</span>
            {gains.map((g) => (
              <span key={g.kind} className="tnum rounded-full bg-amber-soft px-2 py-0.5 font-medium text-amber-deep">
                {gainText(g)}
              </span>
            ))}
            {extraChip && <span className="tnum rounded-full bg-[#E6ECF8] px-2 py-0.5 font-medium text-[#2B4C94]">{extraChip}</span>}
          </div>
        )}
      </div>
      <div className={`relative flex items-center rounded-full ${selected ? 'bg-amber-soft' : 'bg-mist/60'}`}>
        <GainPops pops={pops} onDone={dropPop} size="sm" />
        <StepButton label={t('remove', { name })} onClick={dec} disabled={qty === 0}>
          −
        </StepButton>
        <div className="tnum relative h-6 w-9 overflow-hidden text-center font-display text-lg font-bold" aria-live="polite" aria-label={t('qtyOf', { name })}>
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              key={qty}
              className="absolute inset-0 leading-6"
              initial={{ y: -18, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 18, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            >
              {qty}
            </motion.span>
          </AnimatePresence>
        </div>
        <StepButton label={t('add', { name })} onClick={inc} disabled={qty >= comp.maxQty}>
          +
        </StepButton>
      </div>
    </div>
  );
}
