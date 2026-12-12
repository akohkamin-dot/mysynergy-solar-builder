import {
  AIRCON_KW,
  APPLIANCES,
  BATTERY_USABLE,
  CASE_TYPES,
  IMPACT,
  INVERTER_OVERSIZE_RATIO,
  PEAK_SUN_HOURS,
  SOLAR_HOURS,
  componentsFor,
  type Appliance,
  type CaseType,
} from '../config/components';
import type { Qty, Summary } from './calc';

export interface Segment {
  kind: 'solar' | 'battery' | 'grid';
  from: number;
  to: number;
}

export interface Impact {
  usageKwh: number;
  monthlyKwh: number;
  savingsRm: number;
  coverage: number;
  peakKw: number;
  unlocked: number;
  appliances: Appliance[];
  next?: { appliance: Appliance; needKw: number };
  aircons: number;
  usableKwh: number;
  backupBasicH: number;
  backupHeavyH: number;
  batteryHours: number;
  batteryEnd: number;
  solarDayShare: number;
  hasSolar: boolean;
  segments: Segment[];
}

/** 把系統數字翻成白話成果 / turn system numbers into plain-language results */
export function computeImpact(summary: Summary, caseType: CaseType, monthlyBill: number): Impact {
  const cfg = IMPACT[caseType];
  const usageKwh = monthlyBill / cfg.tariff;
  const monthlyKwh = summary.dailyKwh * 30;
  const savingsRm = Math.min(monthlyKwh, usageKwh) * cfg.tariff;
  const coverage = usageKwh > 0 ? Math.min(1, monthlyKwh / usageKwh) : 0;

  const peakKw = summary.peakKw;
  const appliances = APPLIANCES[caseType];
  let cum = 0;
  let unlocked = 0;
  for (const a of appliances) {
    if (cum + a.kw <= peakKw + 1e-9) {
      cum += a.kw;
      unlocked++;
    } else break;
  }
  const nextA = appliances[unlocked];
  const next = nextA ? { appliance: nextA, needKw: cum + nextA.kw - peakKw } : undefined;

  const usableKwh = summary.batteryKwh * BATTERY_USABLE;
  const backupBasicH = usableKwh / cfg.backupBasicKw;
  const backupHeavyH = usableKwh / cfg.backupHeavyKw;

  const [sunUp, sunDown] = SOLAR_HOURS;
  const nightLen = 24 - (sunDown - sunUp);
  const dailyUse = usageKwh / 30;
  const dayUse = dailyUse * cfg.dayShare;
  const nightUse = dailyUse - dayUse;
  const hasSolar = summary.kwp > 0;
  const excess = Math.max(0, summary.dailyKwh - dayUse);
  const stored = Math.min(usableKwh, excess);
  const eveningLoad = nightUse / nightLen;
  const batteryHours = eveningLoad > 0 ? Math.min(nightLen, stored / eveningLoad) : 0;
  const batteryEnd = sunDown + batteryHours;
  const solarDayShare = dayUse > 0 ? Math.min(1, summary.dailyKwh / dayUse) : 1;

  const segments: Segment[] = [];
  const push = (kind: Segment['kind'], from: number, to: number) => {
    if (to - from > 0.01) segments.push({ kind, from, to });
  };
  if (!hasSolar) push('grid', 0, 24);
  else {
    const wrap = Math.max(0, batteryEnd - 24);
    push('battery', 0, wrap);
    push('grid', wrap, sunUp);
    push('solar', sunUp, sunDown);
    push('battery', sunDown, Math.min(batteryEnd, 24));
    push('grid', Math.min(batteryEnd, 24), 24);
  }

  return {
    usageKwh,
    monthlyKwh,
    savingsRm,
    coverage,
    peakKw,
    unlocked,
    appliances,
    next,
    aircons: Math.floor(peakKw / AIRCON_KW),
    usableKwh,
    backupBasicH,
    backupHeavyH,
    batteryHours,
    batteryEnd,
    solarDayShare,
    hasSolar,
    segments,
  };
}

/** 依電費自動配一套 / build a recommended system from the monthly bill */
export function recommend(caseType: CaseType, monthlyBill: number): Qty {
  const cfg = IMPACT[caseType];
  const usage = monthlyBill / cfg.tariff;
  const [min, max] = CASE_TYPES[caseType].kwpRange;
  const target = Math.min(max, Math.max(min, usage / (30 * PEAK_SUN_HOURS)));
  const qty: Qty = {};

  const panel = componentsFor(caseType, 'panel')[0];
  if (!panel?.specs.watt) return qty;
  const step = panel.step ?? 1;
  const n = Math.min(panel.maxQty, Math.ceil((target * 1000) / panel.specs.watt / step) * step);
  qty[panel.id] = n;
  const kwp = (n * panel.specs.watt) / 1000;

  const need = kwp / INVERTER_OVERSIZE_RATIO;
  const invs = componentsFor(caseType, 'inverter');
  let best: { id: string; units: number; cap: number } | null = null;
  for (const inv of invs) {
    const kw = inv.specs.kw ?? 0;
    if (!kw) continue;
    const units = Math.max(1, Math.ceil(need / kw));
    if (units > inv.maxQty) continue;
    const cap = units * kw;
    if (!best || cap < best.cap || (cap === best.cap && units < best.units)) best = { id: inv.id, units, cap };
  }
  if (!best && invs.length) {
    const big = invs[invs.length - 1];
    best = { id: big.id, units: big.maxQty, cap: 0 };
  }
  if (best) qty[best.id] = best.units;

  const nightUse = (usage / 30) * (1 - cfg.dayShare);
  const batTarget = (nightUse * 0.7) / BATTERY_USABLE;
  const bats = componentsFor(caseType, 'battery');
  const pick = bats.find((b) => (b.specs.kwh ?? 0) >= batTarget);
  if (pick) qty[pick.id] = 1;
  else if (bats.length) {
    const big = bats[bats.length - 1];
    qty[big.id] = Math.min(big.maxQty, Math.ceil(batTarget / (big.specs.kwh ?? 1)));
  }

  const ctrls = componentsFor(caseType, 'controller');
  const monitor = ctrls[ctrls.length - 1];
  if (monitor) qty[monitor.id] = 1;
  return qty;
}

/** 18.5 → "6:30pm"；超過 24 會繞回隔天 / format an hour of day */
export function fmtTime(hour: number) {
  const h = ((hour % 24) + 24) % 24;
  let hh = Math.floor(h);
  let mm = Math.round(((h - hh) * 60) / 15) * 15;
  if (mm === 60) {
    hh = (hh + 1) % 24;
    mm = 0;
  }
  const suffix = hh < 12 ? 'am' : 'pm';
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return mm ? `${h12}:${String(mm).padStart(2, '0')}${suffix}` : `${h12}${suffix}`;
}
