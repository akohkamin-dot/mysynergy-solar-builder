import { describe, expect, it } from 'vitest';
import { round, summarize } from './calc';
import { computeImpact, fmtTime, recommend, type Segment } from './impact';

/** Same display rule as ImpactPanel.useFmtHours, without rendering React. */
function backupReadout(hours: number): string {
  if (hours >= 48) return `${round(hours / 24, 1)} days`;
  return hours >= 10 ? `${Math.round(hours)} hours` : `${round(hours, 1)} hours`;
}

function expectSegments(actual: Segment[], expected: Array<[Segment['kind'], number, number]>) {
  expect(actual).toHaveLength(expected.length);
  actual.forEach((segment, index) => {
    const [kind, from, to] = expected[index];
    expect(segment.kind).toBe(kind);
    expect(segment.from).toBeCloseTo(from, 5);
    expect(segment.to).toBeCloseTo(to, 5);
  });
}

describe('recommend', () => {
  it('configures a RM 300 home as 11 × 550W, 5 kW, 10 kWh, and Wi-Fi monitoring (HANDOFF 5.6)', () => {
    expect(recommend('residential', 300)).toEqual({
      'res-panel-550': 11,
      'res-inv-hybrid-5': 1,
      'res-bat-10': 1,
      'res-ctrl-monitor': 1,
    });
  });

  it('configures a RM 20,000 factory as 690 × 620W and 7 × 50 kW (HANDOFF 5.6)', () => {
    expect(recommend('commercial', 20000)).toEqual({
      'com-panel-620': 690,
      'com-inv-string-50': 7,
      'com-bat-200': 2,
      'com-ctrl-monitor': 1,
    });
  });

  it('lifts a zero bill to the smallest in-range system for each case', () => {
    expect(recommend('residential', 0)).toEqual({
      'res-panel-550': 6,
      'res-inv-hybrid-5': 1,
      'res-bat-5': 1,
      'res-ctrl-monitor': 1,
    });
    expect(recommend('commercial', 0)).toEqual({
      'com-panel-620': 90,
      'com-inv-string-50': 1,
      'com-bat-50': 1,
      'com-ctrl-monitor': 1,
    });
  });

  it('caps a high bill at panel and battery limits, and picks the smaller inverter combination', () => {
    expect(recommend('residential', 10_000)).toEqual({
      'res-panel-550': 28,
      'res-inv-hybrid-12': 1,
      'res-bat-15': 10,
      'res-ctrl-monitor': 1,
    });
    const highFactory = {
      'com-panel-620': 800,
      'com-inv-string-100': 4,
      'com-bat-200': 10,
      'com-ctrl-monitor': 1,
    };
    expect(recommend('commercial', 80_000)).toEqual({ ...highFactory, 'com-bat-200': 6 });
    expect(recommend('commercial', 150_000)).toEqual(highFactory);
    expect(recommend('commercial', 500_000)).toEqual(highFactory);
  });
});

describe('computeImpact', () => {
  it('covers 100% of a RM 300 home bill, reaches 4:30am, and backs up essentials for 18 hours (HANDOFF 5.6)', () => {
    const summary = summarize('residential', recommend('residential', 300));
    const impact = computeImpact(summary, 'residential', 300);

    expect(summary.kwp).toBeCloseTo(6.05, 5);
    expect(impact.usageKwh).toBeCloseTo(600, 5);
    expect(impact.monthlyKwh).toBeCloseTo(635.25, 5);
    expect(impact.savingsRm).toBeCloseTo(300, 5);
    expect(impact.coverage).toBe(1);
    expect(Math.round(impact.coverage * 100)).toBe(100);
    expect(impact.batteryEnd).toBeCloseTo(28.5, 5);
    expect(fmtTime(impact.batteryEnd)).toBe('4:30am');
    expect(impact.backupBasicH).toBeCloseTo(18, 5);
    expect(backupReadout(impact.backupBasicH)).toBe('18 hours');
    expect(impact.backupHeavyH).toBeCloseTo(9 / 1.7, 5);
    expectSegments(impact.segments, [
      ['battery', 0, 4.5],
      ['grid', 4.5, 8],
      ['solar', 8, 18],
      ['battery', 18, 24],
    ]);
  });

  it('saves less than the bill when 10 × 550W does not cover a RM 300 home', () => {
    const impact = computeImpact(summarize('residential', { 'res-panel-550': 10 }), 'residential', 300);
    expect(impact.monthlyKwh).toBeCloseTo(577.5, 5);
    expect(impact.savingsRm).toBeCloseTo(288.75, 5);
    expect(impact.coverage).toBeCloseTo(0.9625, 5);
    expect(Math.round(impact.coverage * 100)).toBe(96);
    expect(impact.backupBasicH).toBe(0);
    expect(impact.peakKw).toBeCloseTo(4.675, 5);
    expect(impact.unlocked).toBe(7);
    expect(impact.appliances.slice(0, impact.unlocked).map((item) => item.id)).toEqual([
      'lights',
      'fridge',
      'tv',
      'fans',
      'washer',
      'ac1',
      'ac2',
    ]);
    expect(impact.next?.appliance.id).toBe('heater');
    expect(impact.next?.needKw).toBeCloseTo(1.725, 5);
    expect(impact.aircons).toBe(3);
  });

  it('reads a 5 kWh + 2 × 15 kWh mix as about 2.6 days of essentials and 19 hours with air-con (HANDOFF 5.6)', () => {
    const summary = summarize('residential', { 'res-bat-5': 1, 'res-bat-15': 2 });
    expect(summary.batteryKwh).toBe(35);
    const impact = computeImpact(summary, 'residential', 300);
    expect(impact.usableKwh).toBeCloseTo(31.5, 5);
    expect(impact.backupBasicH).toBeCloseTo(63, 5);
    expect(impact.backupHeavyH).toBeCloseTo(31.5 / 1.7, 5);
    expect(backupReadout(impact.backupBasicH)).toBe('2.6 days');
    expect(backupReadout(impact.backupHeavyH)).toBe('19 hours');
  });

  it('covers a RM 20,000 factory bill and unlocks every daytime load except the chiller (HANDOFF 5.6)', () => {
    const summary = summarize('commercial', recommend('commercial', 20000));
    const impact = computeImpact(summary, 'commercial', 20000);

    expect(summary.kwp).toBeCloseTo(427.8, 5);
    expect(summary.inverterKw).toBe(7 * 50);
    expect(impact.savingsRm).toBeCloseTo(20_000, 5);
    expect(impact.coverage).toBe(1);
    expect(Math.round(impact.coverage * 100)).toBe(100);
    expect(impact.peakKw).toBe(350);
    expect(impact.backupBasicH).toBeCloseTo(18, 5);
    expect(impact.backupHeavyH).toBeCloseTo(4.5, 5);
    expect(impact.unlocked).toBe(8);
    expect(impact.next?.appliance.id).toBe('chiller');
    expect(impact.next?.needKw).toBeCloseTo(46, 5);
    expect(impact.aircons).toBe(Math.floor(350 / 1.2));
  });

  it('keeps an empty selection on grid power with nothing unlocked', () => {
    const impact = computeImpact(summarize('residential', {}), 'residential', 300);
    expect(impact.hasSolar).toBe(false);
    expect(impact.savingsRm).toBe(0);
    expect(impact.coverage).toBe(0);
    expect(impact.monthlyKwh).toBe(0);
    expect(impact.unlocked).toBe(0);
    expect(impact.aircons).toBe(0);
    expect(impact.backupBasicH).toBe(0);
    expect(impact.backupHeavyH).toBe(0);
    expect(impact.next?.appliance.id).toBe('lights');
    expect(impact.next?.needKw).toBeCloseTo(0.1, 5);
    expect(impact.segments).toEqual([{ kind: 'grid', from: 0, to: 24 }]);
  });

  it('stays finite when the bill is zero', () => {
    const home = computeImpact(summarize('residential', recommend('residential', 0)), 'residential', 0);
    const factory = computeImpact(summarize('commercial', recommend('commercial', 0)), 'commercial', 0);
    for (const impact of [home, factory]) {
      expect(impact.usageKwh).toBe(0);
      expect(impact.savingsRm).toBe(0);
      expect(impact.coverage).toBe(0);
      expect(impact.hasSolar).toBe(true);
      expect(impact.batteryHours).toBe(0);
      expect(Number.isFinite(impact.monthlyKwh)).toBe(true);
      expect(Number.isFinite(impact.solarDayShare)).toBe(true);
    }
    expectSegments(home.segments, [
      ['grid', 0, 8],
      ['solar', 8, 18],
      ['grid', 18, 24],
    ]);
  });

  it('does not save more than generation when the bill is far above the system', () => {
    const home = computeImpact(summarize('residential', { 'res-panel-550': 10 }), 'residential', 100_000);
    expect(home.savingsRm).toBeCloseTo(288.75, 5);
    expect(home.savingsRm).toBeLessThan(100_000);
    expect(home.coverage).toBeCloseTo(577.5 / 200_000, 5);
    expect(Math.round(home.coverage * 100)).toBe(0);

    const factory = computeImpact(summarize('commercial', { 'com-panel-620': 100, 'com-inv-string-50': 1 }), 'commercial', 500_000);
    const generationValue = factory.monthlyKwh * 0.45;
    expect(factory.savingsRm).toBeCloseTo(generationValue, 5);
    expect(factory.savingsRm).toBeLessThan(500_000);
    expect(factory.coverage).toBeLessThan(0.05);
  });

  it('unlocks every home appliance once peak covers the list, and stops at the inverter cap', () => {
    const open = computeImpact(summarize('residential', { 'res-panel-550': 30 }), 'residential', 300);
    expect(open.unlocked).toBe(open.appliances.length);
    expect(open.next).toBeUndefined();
    expect(open.aircons).toBe(Math.floor(open.peakKw / 1.2));

    const capped = computeImpact(
      summarize('residential', { 'res-panel-550': 30, 'res-inv-hybrid-12': 1 }),
      'residential',
      300,
    );
    expect(capped.peakKw).toBe(12);
    expect(capped.unlocked).toBe(8);
    expect(capped.next?.appliance.id).toBe('ev');
    expect(capped.next?.needKw).toBeCloseTo(1.4, 5);
    expect(capped.aircons).toBe(10);
  });

  it('unlocks only factory lighting when daytime peak is just above 5 kW', () => {
    const impact = computeImpact(summarize('commercial', { 'com-panel-620': 10 }), 'commercial', 20_000);
    expect(impact.peakKw).toBeCloseTo(5.27, 5);
    expect(impact.unlocked).toBe(1);
    expect(impact.appliances[0].id).toBe('lighting');
    expect(impact.next?.appliance.id).toBe('office');
    expect(impact.next?.needKw).toBeCloseTo(14.73, 5);
    expect(impact.aircons).toBe(4);
  });

  it('gives the RM 300 home system enough peak for two air-cons but not the water heater', () => {
    const impact = computeImpact(summarize('residential', recommend('residential', 300)), 'residential', 300);
    expect(impact.peakKw).toBe(5);
    expect(impact.unlocked).toBe(7);
    expect(impact.next?.appliance.id).toBe('heater');
    expect(impact.next?.needKw).toBeCloseTo(1.4, 5);
    expect(impact.aircons).toBe(4);
  });
});

describe('fmtTime', () => {
  it('formats hours on a 15-minute clock and wraps past midnight', () => {
    expect(fmtTime(18.5)).toBe('6:30pm');
    expect(fmtTime(28.5)).toBe('4:30am');
    expect(fmtTime(0)).toBe('12am');
    expect(fmtTime(12)).toBe('12pm');
    expect(fmtTime(24)).toBe('12am');
    expect(fmtTime(8)).toBe('8am');
    expect(fmtTime(18)).toBe('6pm');
    expect(fmtTime(18.12)).toBe('6pm');
    expect(fmtTime(18.2)).toBe('6:15pm');
    expect(fmtTime(18.99)).toBe('7pm');
  });
});
