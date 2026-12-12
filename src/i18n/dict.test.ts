import { describe, expect, it } from 'vitest';
import { dict, type DictKey } from './dict';

const LANGS = ['zh', 'en', 'ms'] as const;
const PLACEHOLDER = /\{[a-zA-Z0-9_]+\}/g;

function placeholders(value: string): string[] {
  return value.match(PLACEHOLDER) ?? [];
}

describe('dict', () => {
  it('exposes zh, en, and ms', () => {
    expect(Object.keys(dict).sort()).toEqual(['en', 'ms', 'zh']);
  });

  it('uses the same key set in zh, en, and ms', () => {
    const zhKeys = Object.keys(dict.zh).sort();
    expect(zhKeys.length).toBeGreaterThan(0);
    expect(Object.keys(dict.en).sort()).toEqual(zhKeys);
    expect(Object.keys(dict.ms).sort()).toEqual(zhKeys);
  });

  it('stores a non-empty string for every key', () => {
    for (const lang of LANGS) {
      for (const [key, value] of Object.entries(dict[lang])) {
        expect(typeof value, `${lang}.${key}`).toBe('string');
        expect((value as string).trim().length, `${lang}.${key}`).toBeGreaterThan(0);
      }
    }
  });

  it('keeps the same {placeholder} tokens, in the same order, in every language', () => {
    const keys = Object.keys(dict.zh) as DictKey[];
    const withTokens = keys.filter((key) => placeholders(dict.zh[key]).length > 0);
    expect(withTokens.length).toBeGreaterThan(0);

    for (const key of keys) {
      const expected = placeholders(dict.zh[key]);
      expect(placeholders(dict.en[key]), `en.${key}`).toEqual(expected);
      expect(placeholders(dict.ms[key]), `ms.${key}`).toEqual(expected);
    }
  });
});
