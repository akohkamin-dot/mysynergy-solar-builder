import { afterEach, describe, expect, it } from 'vitest';
import { COMPONENT_BY_ID, COMPONENTS } from '../config/components';
import { recommend } from './impact';
import { fmtGain, formatMoney, gainPerTap, summarize, type Warning } from './calc';

/** HANDOFF 5.6 checks the priced total, then prices go back to null. */
function withUnitPrice<T>(price: number, run: () => T): T {
  const previous = COMPONENTS.map((comp) => comp.price);
  for (const comp of COMPONENTS) comp.price = price;
  try {
    return run();
  } finally {
    COMPONENTS.forEach((comp, index) => {
      comp.price = previous[index] ?? null;
    });
  }
}

function rangeWarning(kwp: number, min: number, max: number): Warning {
  return { kind: 'range', kwp, min, max };
}

describe('summarize', () => {
  afterEach(() => {
    expect(COMPONENTS.every((comp) => comp.price === null)).toBe(true);
  });

  it('returns an empty system for no selection, zeroes, and unknown ids', () => {
    for (const caseType of ['residential', 'commercial'] as const) {
      const summary = summarize(caseType, {});
      expect(summary.items).toEqual([]);
      expect(summary.kwp).toBe(0);
      expect(summary.dailyKwh).toBe(0);
      expect(summary.inverterKw).toBe(0);
      expect(summary.batteryKwh).toBe(0);
      expect(summary.peakKw).toBe(0);
      expect(summary.total).toBeNull();
      expect(summary.warnings).toEqual([]);
    }

    const ignored = summarize('residential', { 'res-panel-550': 0, 'not-a-part': 4 });
    expect(ignored.items).toEqual([]);
    expect(ignored.warnings).toEqual([]);
  });

  it('sizes 10 × 550W as 5.5 kWp and 19.25 kWh/day (HANDOFF 5.6)', () => {
    const panelsOnly = summarize('residential', { 'res-panel-550': 10 });
    expect(panelsOnly.kwp).toBeCloseTo(5.5, 5);
    expect(panelsOnly.dailyKwh).toBeCloseTo(19.25, 5);
    expect(panelsOnly.batteryKwh).toBe(0);
    expect(panelsOnly.inverterKw).toBe(0);
    expect(panelsOnly.peakKw).toBeCloseTo(4.675, 5);
    expect(panelsOnly.warnings).toEqual([{ kind: 'noInverter' }]);

    const withInverter = summarize('residential', { 'res-panel-550': 10, 'res-inv-hybrid-8': 1 });
    expect(withInverter.kwp).toBeCloseTo(5.5, 5);
    expect(withInverter.dailyKwh).toBeCloseTo(19.25, 5);
    expect(withInverter.inverterKw).toBe(8);
    expect(withInverter.peakKw).toBeCloseTo(4.675, 5);
    expect(withInverter.warnings).toEqual([]);
  });

  it('adds mixed battery models into one kWh total', () => {
    const summary = summarize('residential', { 'res-bat-5': 1, 'res-bat-15': 2 });
    expect(summary.batteryKwh).toBe(35);
    expect(summary.kwp).toBe(0);
    expect(summary.warnings).toEqual([]);
  });

  it('caps usable peak at the inverter rating', () => {
    const capped = summarize('residential', { 'res-panel-550': 20, 'res-inv-hybrid-5': 1 });
    expect(capped.kwp).toBeCloseTo(11, 5);
    expect(capped.dailyKwh).toBeCloseTo(38.5, 5);
    expect(capped.peakKw).toBe(5);
    expect(capped.warnings).toEqual([{ kind: 'oversize' }]);

    const uncapped = summarize('residential', { 'res-panel-550': 20 });
    expect(uncapped.peakKw).toBeCloseTo(9.35, 5);
  });

  it('flags missing inverter, oversize above 1.3×, and kWp outside the case range', () => {
    expect(summarize('residential', { 'res-panel-550': 4 }).warnings).toEqual([
      { kind: 'noInverter' },
      rangeWarning(2.2, 3, 15),
    ]);

    expect(summarize('residential', { 'res-panel-550': 11, 'res-inv-hybrid-5': 1 }).warnings).toEqual([]);
    expect(summarize('residential', { 'res-panel-550': 12, 'res-inv-hybrid-5': 1 }).warnings).toEqual([
      { kind: 'oversize' },
    ]);

    expect(summarize('residential', { 'res-panel-550': 28, 'res-inv-hybrid-5': 1 }).warnings).toEqual([
      { kind: 'oversize' },
      rangeWarning(15.4, 3, 15),
    ]);

    expect(summarize('residential', { 'res-panel-550': 6, 'res-inv-hybrid-5': 1 }).warnings).toEqual([]);
    expect(summarize('residential', { 'res-panel-550': 27, 'res-inv-hybrid-12': 1 }).warnings).toEqual([]);

    expect(summarize('commercial', { 'com-panel-620': 70, 'com-inv-string-50': 1 }).warnings).toEqual([
      rangeWarning(43.4, 50, 500),
    ]);
    expect(summarize('commercial', { 'com-panel-700': 714, 'com-inv-string-150': 3 }).warnings).toEqual([]);
    expect(summarize('commercial', { 'com-panel-700': 715, 'com-inv-string-150': 3 }).warnings).toEqual([
      rangeWarning(500.5, 50, 500),
    ]);
    expect(summarize('commercial', { 'com-panel-620': 200, 'com-inv-string-50': 1 }).warnings).toEqual([
      { kind: 'oversize' },
    ]);
  });

  it('sorts line items by category and tier and leaves subtotals null while prices are null', () => {
    const summary = summarize('residential', {
      'res-ctrl-monitor': 1,
      'res-bat-10': 2,
      'res-inv-hybrid-8': 1,
      'res-panel-620': 4,
      'res-panel-550': 6,
    });
    expect(summary.items.map((item) => item.comp.id)).toEqual([
      'res-panel-550',
      'res-panel-620',
      'res-inv-hybrid-8',
      'res-bat-10',
      'res-ctrl-monitor',
    ]);
    expect(summary.total).toBeNull();
    expect(summary.items.every((item) => item.subtotal === null)).toBe(true);
  });

  it('totals RM 253,000 when every price is RM 1,000 for 253 units, then restores null (HANDOFF 5.6)', () => {
    const qty = {
      'com-panel-620': 240,
      'com-inv-string-50': 7,
      'com-bat-50': 5,
      'com-ctrl-monitor': 1,
    };
    expect(Object.values(qty).reduce((sum, n) => sum + n, 0)).toBe(253);

    const priced = withUnitPrice(1000, () => summarize('commercial', qty));
    expect(priced.total).toBe(253_000);
    expect(formatMoney(priced.total ?? 0)).toBe('253,000');
    expect(priced.items.every((item) => item.subtotal === item.qty * 1000)).toBe(true);

    const restored = summarize('commercial', qty);
    expect(restored.total).toBeNull();
    expect(restored.items.every((item) => item.subtotal === null)).toBe(true);
  });

  it('returns a null total when any selected part has no price', () => {
    const qty = { 'res-panel-550': 10, 'res-inv-hybrid-5': 1 };
    withUnitPrice(1000, () => {
      expect(summarize('residential', qty).total).toBe(11_000);
      COMPONENT_BY_ID['res-panel-550'].price = null;
      const mixed = summarize('residential', qty);
      expect(mixed.total).toBeNull();
      expect(mixed.items.map((item) => item.subtotal)).toEqual([null, 1000]);
    });
  });
});

describe('bill-based recommendation through summarize', () => {
  it('builds the RM 300 home as 6.05 kWp, 5 kW inverter, and 10 kWh (HANDOFF 5.6)', () => {
    const summary = summarize('residential', recommend('residential', 300));
    expect(summary.kwp).toBeCloseTo(6.05, 5);
    expect(summary.dailyKwh).toBeCloseTo(21.175, 5);
    expect(summary.inverterKw).toBe(5);
    expect(summary.batteryKwh).toBe(10);
    expect(summary.warnings).toEqual([]);
  });

  it('builds the RM 20,000 factory as 427.8 kWp and 7 × 50 kW (HANDOFF 5.6)', () => {
    const summary = summarize('commercial', recommend('commercial', 20000));
    expect(summary.kwp).toBeCloseTo(427.8, 5);
    expect(summary.dailyKwh).toBeCloseTo(1497.3, 5);
    expect(summary.inverterKw).toBe(350);
    expect(summary.warnings).toEqual([]);
  });

  it('clamps a zero bill up to the bottom of each case range', () => {
    const home = summarize('residential', recommend('residential', 0));
    const factory = summarize('commercial', recommend('commercial', 0));
    expect(home.kwp).toBeCloseTo(3.3, 5);
    expect(home.kwp).toBeGreaterThanOrEqual(3);
    expect(factory.kwp).toBeCloseTo(55.8, 5);
    expect(factory.kwp).toBeGreaterThanOrEqual(50);
    expect(home.warnings).toEqual([]);
    expect(factory.warnings).toEqual([]);
  });

  it('clamps a high bill to the top of each case range', () => {
    const home = summarize('residential', recommend('residential', 10_000));
    const factory = summarize('commercial', recommend('commercial', 500_000));
    expect(home.kwp).toBeCloseTo(15.4, 5);
    expect(home.warnings).toEqual([rangeWarning(15.4, 3, 15)]);
    expect(factory.kwp).toBeCloseTo(496, 5);
    expect(factory.kwp).toBeLessThanOrEqual(500);
    expect(factory.inverterKw).toBe(400);
    expect(factory.warnings).toEqual([]);
  });
});

describe('gainPerTap and fmtGain', () => {
  it('reports peak and daily gain for panels, storage for batteries, and output for inverters', () => {
    const homePanel = gainPerTap(COMPONENT_BY_ID['res-panel-550']);
    expect(homePanel).toHaveLength(2);
    expect(homePanel[0]).toMatchObject({ kind: 'peak' });
    expect(homePanel[0].value).toBeCloseTo(0.4675, 5);
    expect(homePanel[1]).toMatchObject({ kind: 'daily' });
    expect(homePanel[1].value).toBeCloseTo(1.925, 5);

    const factoryPanel = gainPerTap(COMPONENT_BY_ID['com-panel-620']);
    expect(factoryPanel[0].value).toBeCloseTo(5.27, 5);
    expect(factoryPanel[1].value).toBeCloseTo(21.7, 5);

    expect(gainPerTap(COMPONENT_BY_ID['res-bat-10'])).toEqual([{ kind: 'store', value: 10 }]);
    expect(gainPerTap(COMPONENT_BY_ID['res-inv-hybrid-5'])).toEqual([{ kind: 'output', value: 5 }]);
    expect(gainPerTap(COMPONENT_BY_ID['com-inv-string-50'])).toEqual([{ kind: 'output', value: 50 }]);
    expect(gainPerTap(COMPONENT_BY_ID['res-ctrl-monitor'])).toEqual([]);
  });

  it('rounds gain text by magnitude and formats ringgit', () => {
    expect(fmtGain(0.4675)).toBe('0.47');
    expect(fmtGain(1.925)).toBe('1.93');
    expect(fmtGain(10)).toBe('10');
    expect(fmtGain(10.55)).toBe('10.6');
    expect(fmtGain(19.25)).toBe('19.3');
    expect(fmtGain(100)).toBe('100');
    expect(fmtGain(1497.3)).toBe('1497');
    expect(formatMoney(253_000)).toBe('253,000');
    expect(formatMoney(1000)).toBe('1,000');
  });
});
