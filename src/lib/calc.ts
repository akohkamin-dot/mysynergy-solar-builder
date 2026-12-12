import {
  CASE_TYPES,
  CATEGORY_ORDER,
  COMPONENT_BY_ID,
  INVERTER_OVERSIZE_RATIO,
  PEAK_DERATE,
  PEAK_SUN_HOURS,
  type CaseType,
  type SolarComponent,
} from '../config/components';

export type Qty = Record<string, number>;
export type Warning =
  | { kind: 'noInverter' }
  | { kind: 'oversize' }
  | { kind: 'range'; kwp: number; min: number; max: number };

export interface LineItem {
  comp: SolarComponent;
  qty: number;
  subtotal: number | null;
}

export interface Summary {
  items: LineItem[];
  kwp: number;
  inverterKw: number;
  batteryKwh: number;
  dailyKwh: number;
  /** 大太陽時可用的峰值功率（受逆變器上限限制）/ usable peak kW at strong sun, capped by inverter */
  peakKw: number;
  /** null 代表至少一個元件價格待定 / null when any selected part has no price */
  total: number | null;
  warnings: Warning[];
}

export function summarize(caseType: CaseType, qty: Qty): Summary {
  const items: LineItem[] = Object.entries(qty)
    .filter(([id, n]) => n > 0 && COMPONENT_BY_ID[id])
    .map(([id, n]) => {
      const comp = COMPONENT_BY_ID[id];
      return { comp, qty: n, subtotal: comp.price === null ? null : comp.price * n };
    })
    .sort(
      (a, b) =>
        CATEGORY_ORDER.indexOf(a.comp.category) - CATEGORY_ORDER.indexOf(b.comp.category) || a.comp.tier - b.comp.tier,
    );

  let watts = 0;
  let inverterKw = 0;
  let batteryKwh = 0;
  for (const { comp, qty: n } of items) {
    watts += (comp.specs.watt ?? 0) * n;
    inverterKw += (comp.specs.kw ?? 0) * n;
    batteryKwh += (comp.specs.kwh ?? 0) * n;
  }
  const kwp = watts / 1000;

  const allPriced = items.length > 0 && items.every((i) => i.subtotal !== null);
  const total = allPriced ? items.reduce((s, i) => s + (i.subtotal ?? 0), 0) : null;

  const warnings: Warning[] = [];
  if (kwp > 0 && inverterKw === 0) warnings.push({ kind: 'noInverter' });
  if (inverterKw > 0 && kwp > inverterKw * INVERTER_OVERSIZE_RATIO) warnings.push({ kind: 'oversize' });
  const [min, max] = CASE_TYPES[caseType].kwpRange;
  if (kwp > 0 && (kwp < min || kwp > max)) warnings.push({ kind: 'range', kwp: round(kwp, 2), min, max });

  const panelPeak = kwp * PEAK_DERATE;
  const peakKw = inverterKw > 0 ? Math.min(panelPeak, inverterKw) : panelPeak;

  return { items, kwp, inverterKw, batteryKwh, dailyKwh: kwp * PEAK_SUN_HOURS, peakKw, total, warnings };
}

export type Gain = { kind: 'peak' | 'daily' | 'store' | 'output'; value: number };

/**
 * 每按一次 + 會增加多少 / what one tap of + adds.
 * 板子：大太陽峰值 kW + 日發電 kWh；電池：儲電 kWh；逆變器：輸出上限 kW。
 */
export function gainPerTap(comp: SolarComponent): Gain[] {
  const n = comp.step ?? 1;
  if (comp.specs.watt) {
    const kw = (comp.specs.watt * n) / 1000;
    return [
      { kind: 'peak', value: kw * PEAK_DERATE },
      { kind: 'daily', value: kw * PEAK_SUN_HOURS },
    ];
  }
  if (comp.specs.kwh) return [{ kind: 'store', value: comp.specs.kwh * n }];
  if (comp.specs.kw) return [{ kind: 'output', value: comp.specs.kw * n }];
  return [];
}

export function fmtGain(v: number) {
  return v >= 100 ? String(Math.round(v)) : v >= 10 ? round(v, 1).toString() : round(v, 2).toString();
}

export function round(n: number, dp = 1) {
  const f = 10 ** dp;
  return Math.round(n * f) / f;
}

export function formatMoney(n: number) {
  return n.toLocaleString('en-MY', { maximumFractionDigits: 0 });
}
