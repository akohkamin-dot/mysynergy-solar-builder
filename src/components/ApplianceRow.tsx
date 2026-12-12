import { createContext, useContext, useMemo, useState } from 'react';
import type { Appliance, IconName } from '../config/components';
import { useT } from '../i18n/LanguageContext';
import { round } from '../lib/calc';
import type { Impact } from '../lib/impact';
import { Icon } from './Icon';

/** Show source kW without inventing precision: 5 → 5.0, 1.2 → 1.2, 0.15 → 0.15. */
function fmtKw(v: number) {
  if (v >= 100) return String(Math.round(v));
  const r = round(Math.abs(v), 2);
  if (v >= 10 || Number.isInteger(r)) return r.toFixed(1);
  const s = r.toFixed(2);
  return s.endsWith('0') ? r.toFixed(1) : s;
}

interface Chip {
  key: string;
  name: Appliance['name'];
  icon: IconName;
  kw: number;
  max: number;
  ids: string[];
}

/** Same-spec air-cons collapse into one chip so the count is the number of units. */
function buildChips(appliances: Appliance[]): Chip[] {
  const chips: Chip[] = [];
  for (const a of appliances) {
    const prev = chips[chips.length - 1];
    if (a.icon === 'aircon' && prev && prev.icon === 'aircon' && prev.kw === a.kw) {
      prev.ids.push(a.id);
      prev.max = Math.max(prev.ids.length, 4);
      continue;
    }
    chips.push({
      key: a.id,
      name: a.name,
      icon: a.icon,
      kw: a.kw,
      max: a.icon === 'aircon' ? 4 : 1,
      ids: [a.id],
    });
  }
  return chips;
}

function defaultCounts(chips: Chip[], appliances: Appliance[], unlocked: number) {
  const on = new Set(appliances.slice(0, unlocked).map((a) => a.id));
  const counts: Record<string, number> = {};
  for (const chip of chips) counts[chip.key] = chip.ids.filter((id) => on.has(id)).length;
  return counts;
}

function Step({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="ui grid h-11 w-11 place-items-center rounded-full text-lg text-ink hover:bg-white active:scale-95 active:bg-zinc-100 disabled:cursor-not-allowed disabled:text-zinc-300 disabled:hover:bg-transparent disabled:active:scale-100"
    >
      {children}
    </button>
  );
}

interface Sim {
  impact: Impact;
  chips: Chip[];
  counts: Record<string, number>;
  custom: boolean;
  used: number;
  peak: number;
  over: boolean;
  fill: number;
  remain: number;
  shortfall: number;
  reset: () => void;
  setCount: (key: string, next: number) => void;
}

const SimContext = createContext<Sim | null>(null);

function useSim() {
  const sim = useContext(SimContext);
  if (!sim) throw new Error('LoadSim missing');
  return sim;
}

/** Shares the load selection between the stage summary and the mobile chip list. */
export function LoadSim({ impact, children }: { impact: Impact; children: React.ReactNode }) {
  const chips = useMemo(() => buildChips(impact.appliances), [impact.appliances]);
  const defaults = useMemo(
    () => defaultCounts(chips, impact.appliances, impact.peakKw > 0 ? impact.unlocked : 0),
    [chips, impact.appliances, impact.unlocked, impact.peakKw],
  );
  const [custom, setCustom] = useState<Record<string, number> | null>(null);
  const counts = custom ?? defaults;
  const used = chips.reduce((sum, chip) => sum + (counts[chip.key] ?? 0) * chip.kw, 0);
  const peak = impact.peakKw;
  const over = used > peak + 1e-6;
  const value = useMemo<Sim>(
    () => ({
      impact,
      chips,
      counts,
      custom: custom !== null,
      used,
      peak,
      over,
      fill: peak <= 0 ? (used > 0 ? 100 : 0) : Math.min(100, (used / peak) * 100),
      remain: Math.max(0, peak - used),
      shortfall: Math.max(0, used - peak),
      reset: () => setCustom(null),
      setCount: (key, next) => setCustom((prev) => ({ ...(prev ?? defaults), [key]: next })),
    }),
    [impact, chips, counts, custom, used, peak, over, defaults],
  );
  return <SimContext.Provider value={value}>{children}</SimContext.Provider>;
}

export function ApplianceChips() {
  const { t, l } = useT();
  const { chips, counts, setCount } = useSim();
  return (
    <ul className="grid grid-cols-2 gap-2 lg:flex lg:flex-wrap">
      {chips.map((chip) => {
        const count = counts[chip.key] ?? 0;
        const on = count > 0;
        const name = l(chip.name);
        const kwLabel = fmtKw(chip.kw);
        const countable = chip.icon === 'aircon';
        return (
          <li key={chip.key} className={`min-w-0 max-w-full ${countable ? 'col-span-2 lg:col-auto' : ''}`}>
            <div className={`flex w-full max-w-full flex-wrap items-center rounded-full border lg:w-auto ${on ? 'border-amber-line bg-amber-soft' : 'border-zinc-200/80 bg-white'}`}>
              <button
                type="button"
                aria-pressed={on}
                aria-label={t('loadToggle', { name, kw: kwLabel })}
                onClick={() => setCount(chip.key, on ? 0 : 1)}
                className={`ui flex min-h-11 w-full min-w-0 items-center gap-2 rounded-full px-2 text-left hover:bg-zinc-50 active:bg-zinc-100 lg:w-auto lg:px-3 ${
                  on ? 'text-amber-deep hover:bg-amber-soft' : 'text-zinc-600'
                }`}
              >
                <Icon name={chip.icon} className="h-4 w-4 shrink-0" />
                <span className="flex min-w-0 flex-col lg:flex-row lg:items-baseline lg:gap-2">
                  <span className="truncate text-xs leading-tight lg:text-sm">{name}</span>
                  <span className="tnum shrink-0 text-[11px] leading-tight lg:text-xs">
                    {kwLabel} kW{countable && count > 1 ? ` ×${count}` : ''}
                  </span>
                </span>
              </button>
              {countable && on && (
                <span className="flex items-center pr-1">
                  <Step label={t('remove', { name })} disabled={false} onClick={() => setCount(chip.key, Math.max(0, count - 1))}>
                    −
                  </Step>
                  <span className="tnum w-4 text-center text-sm font-semibold">{count}</span>
                  <Step label={t('add', { name })} disabled={count >= chip.max} onClick={() => setCount(chip.key, Math.min(chip.max, count + 1))}>
                    +
                  </Step>
                </span>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** Daytime load the user can toggle against the real peak-sun cap. */
export function ApplianceRow() {
  const { t } = useT();
  const { impact, custom, used, peak, over, fill, remain, shortfall, reset } = useSim();

  return (
    <div className="shrink-0 border-t border-zinc-200/80 bg-white px-4 py-2 sm:px-6 sm:py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="tnum text-xs leading-[1.6] text-zinc-500">{t('peakCap', { kw: fmtKw(peak) })}</p>
          <p className="tnum mt-1 text-sm font-semibold tracking-[-0.02em]">{t('loadUsed', { used: fmtKw(used), peak: fmtKw(peak) })}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          {impact.aircons > 0 && <p className="tnum text-xs font-medium text-amber-deep">{t('airconOnly', { n: impact.aircons })}</p>}
          {custom ? (
            <button
              type="button"
              onClick={reset}
              className="ui min-h-11 rounded-full border border-zinc-200/80 px-3 text-xs font-medium text-zinc-600 hover:border-zinc-300 hover:text-ink active:bg-zinc-50"
            >
              {t('loadReset')}
            </button>
          ) : null}
        </div>
      </div>

      <div
        className={`mt-2 h-2 overflow-hidden rounded-full border bg-zinc-50 ${over ? 'border-rose-200' : 'border-zinc-200/80'}`}
        role="meter"
        aria-valuemin={0}
        aria-valuemax={Math.max(peak, used)}
        aria-valuenow={used}
        aria-label={t('loadUsed', { used: fmtKw(used), peak: fmtKw(peak) })}
      >
        <div className={`ui h-full ${over ? 'bg-rose-500' : 'bg-amber'}`} style={{ width: `${fill}%` }} />
      </div>

      <div className="mt-2 hidden lg:block">
        <ApplianceChips />
      </div>

      <p className={`tnum mt-2 text-sm leading-[1.6] ${over ? 'text-rose-800' : 'text-zinc-700'}`} aria-live="polite">
        {peak <= 0 && used <= 0
          ? t('noPeak')
          : over
            ? t('loadOver', { kw: fmtKw(shortfall) })
            : t('loadOk', { kw: fmtKw(remain) })}
      </p>
      <p className="mt-1 text-[11px] leading-[1.6] text-zinc-500">{t('loadNote')}</p>
    </div>
  );
}
