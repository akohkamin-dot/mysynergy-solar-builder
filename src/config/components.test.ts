import { describe, expect, it } from 'vitest';
import {
  CATEGORY_ORDER,
  COMPONENT_BY_ID,
  COMPONENTS,
  componentsFor,
  type CaseType,
  type Category,
  type SolarComponent,
} from './components';

type Expectation = {
  category: Category;
  cases: CaseType[];
  maxQty: number;
  step?: number;
  exclusive?: boolean;
};

const EXPECTED: Record<string, Expectation> = {
  'res-panel-550': { category: 'panel', cases: ['residential'], maxQty: 30 },
  'res-panel-620': { category: 'panel', cases: ['residential'], maxQty: 30 },
  'res-inv-hybrid-5': { category: 'inverter', cases: ['residential'], maxQty: 1, exclusive: true },
  'res-inv-hybrid-8': { category: 'inverter', cases: ['residential'], maxQty: 1, exclusive: true },
  'res-inv-hybrid-10': { category: 'inverter', cases: ['residential'], maxQty: 1, exclusive: true },
  'res-inv-hybrid-12': { category: 'inverter', cases: ['residential'], maxQty: 1, exclusive: true },
  'res-bat-5': { category: 'battery', cases: ['residential'], maxQty: 10 },
  'res-bat-10': { category: 'battery', cases: ['residential'], maxQty: 10 },
  'res-bat-15': { category: 'battery', cases: ['residential'], maxQty: 10 },
  'res-ctrl-mppt': { category: 'controller', cases: ['residential'], maxQty: 2 },
  'res-ctrl-monitor': { category: 'controller', cases: ['residential'], maxQty: 1 },
  'com-panel-620': { category: 'panel', cases: ['commercial'], maxQty: 800, step: 10 },
  'com-panel-700': { category: 'panel', cases: ['commercial'], maxQty: 800, step: 10 },
  'com-inv-string-50': { category: 'inverter', cases: ['commercial'], maxQty: 8 },
  'com-inv-string-100': { category: 'inverter', cases: ['commercial'], maxQty: 8 },
  'com-inv-string-150': { category: 'inverter', cases: ['commercial'], maxQty: 8 },
  'com-bat-50': { category: 'battery', cases: ['commercial'], maxQty: 10 },
  'com-bat-100': { category: 'battery', cases: ['commercial'], maxQty: 10 },
  'com-bat-200': { category: 'battery', cases: ['commercial'], maxQty: 10 },
  'com-ctrl-meter': { category: 'controller', cases: ['commercial'], maxQty: 4 },
  'com-ctrl-monitor': { category: 'controller', cases: ['commercial'], maxQty: 1 },
};

const CATEGORIES = new Set<Category>(CATEGORY_ORDER);

function expectSpecShape(comp: SolarComponent) {
  if (comp.category === 'panel') {
    expect(comp.specs.watt).toBeGreaterThan(0);
    expect(comp.specs.kw).toBeUndefined();
    expect(comp.specs.kwh).toBeUndefined();
    return;
  }
  if (comp.category === 'inverter') {
    expect(comp.specs.kw).toBeGreaterThan(0);
    expect(comp.specs.watt).toBeUndefined();
    expect(comp.specs.kwh).toBeUndefined();
    return;
  }
  if (comp.category === 'battery') {
    expect(comp.specs.kwh).toBeGreaterThan(0);
    expect(comp.specs.watt).toBeUndefined();
    expect(comp.specs.kw).toBeUndefined();
    return;
  }
  expect(comp.specs).toEqual({});
}

describe('COMPONENTS', () => {
  it('has unique ids and a COMPONENT_BY_ID entry for each object', () => {
    const ids = COMPONENTS.map((comp) => comp.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(Object.keys(COMPONENT_BY_ID).sort()).toEqual([...ids].sort());
    expect(Object.keys(EXPECTED).sort()).toEqual([...ids].sort());
    for (const comp of COMPONENTS) {
      expect(COMPONENT_BY_ID[comp.id]).toBe(comp);
    }
  });

  it('uses a known category, a positive integer max quantity, and price null', () => {
    for (const comp of COMPONENTS) {
      const expected = EXPECTED[comp.id];
      expect(CATEGORIES.has(comp.category), comp.id).toBe(true);
      expect(Number.isInteger(comp.maxQty), comp.id).toBe(true);
      expect(comp.maxQty, comp.id).toBeGreaterThan(0);
      expect(comp.price, comp.id).toBeNull();
      expect(comp.category, comp.id).toBe(expected.category);
      expect(comp.cases, comp.id).toEqual(expected.cases);
      expect(comp.maxQty, comp.id).toBe(expected.maxQty);
      expect(comp.step, comp.id).toBe(expected.step);
      expect(comp.exclusive, comp.id).toBe(expected.exclusive);
      expect(Number.isInteger(comp.tier) && comp.tier > 0, comp.id).toBe(true);
      expectSpecShape(comp);
      for (const field of ['name', 'specLabel', 'unit'] as const) {
        for (const lang of ['zh', 'en', 'ms'] as const) {
          expect(comp[field][lang].trim().length, `${comp.id}.${field}.${lang}`).toBeGreaterThan(0);
        }
      }
    }
  });

  it('filters componentsFor by case and category and sorts by tier', () => {
    for (const caseType of ['residential', 'commercial'] as const) {
      for (const category of CATEGORY_ORDER) {
        const list = componentsFor(caseType, category);
        const tiers = list.map((comp) => comp.tier);
        expect([...tiers].sort((a, b) => a - b)).toEqual(tiers);
        for (const comp of list) {
          expect(comp.category).toBe(category);
          expect(comp.cases).toContain(caseType);
        }
      }
    }

    expect(componentsFor('residential', 'panel').map((comp) => comp.id)).toEqual(['res-panel-550', 'res-panel-620']);
    expect(componentsFor('commercial', 'panel').map((comp) => comp.id)).toEqual(['com-panel-620', 'com-panel-700']);
    expect(componentsFor('residential', 'inverter').every((comp) => comp.exclusive === true)).toBe(true);
    expect(componentsFor('residential', 'battery').every((comp) => comp.exclusive === undefined)).toBe(true);
    expect(componentsFor('commercial', 'panel').every((comp) => comp.step === 10)).toBe(true);

    for (const comp of COMPONENTS) {
      for (const caseType of comp.cases) {
        expect(componentsFor(caseType, comp.category).some((item) => item.id === comp.id)).toBe(true);
      }
    }
  });
});
