import { useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import {
  CATEGORY_ICON,
  CATEGORY_ORDER,
  IMPACT,
  BATTERY_USABLE,
  INVERTER_OVERSIZE_RATIO,
  OPTIONAL_CATEGORIES,
  componentsFor,
  type CaseType,
  type Category,
} from '../config/components';
import type { DictKey } from '../i18n/dict';
import { useT } from '../i18n/LanguageContext';
import { round, type Qty } from '../lib/calc';
import { ComponentCard } from './ComponentCard';
import { Icon } from './Icon';

interface Props {
  caseType: CaseType;
  qty: Qty;
  kwp: number;
  onInc: (id: string) => void;
  onDec: (id: string) => void;
}

function hintKey(cat: Category, caseType: CaseType): DictKey {
  if (cat === 'inverter') return caseType === 'residential' ? 'hint_inverter_residential' : 'hint_inverter_commercial';
  return `hint_${cat}` as DictKey;
}

export const sectionId = (cat: Category) => `cat-section-${cat}`;

export function ComponentGrid({ caseType, qty, kwp, onInc, onDec }: Props) {
  const { t } = useT();
  const invs = componentsFor(caseType, 'inverter');
  const need = kwp / INVERTER_OVERSIZE_RATIO;
  const recommendedInv = kwp > 0 ? (invs.find((i) => (i.specs.kw ?? 0) >= need) ?? invs[invs.length - 1]) : undefined;
  const basicKw = IMPACT[caseType].backupBasicKw;

  return (
    <div>
      {CATEGORY_ORDER.map((cat, index) => {
        const list = componentsFor(caseType, cat);
        if (list.length === 0) return null;
        return (
          <section
            key={cat}
            id={sectionId(cat)}
            aria-labelledby={`cat-${cat}`}
            className={`scroll-mt-[34rem] lg:scroll-mt-24 ${index > 0 ? 'mt-8 border-t border-zinc-200/80 pt-8' : ''}`}
          >
            <div className="mb-2 flex items-center gap-3">
              <span className="grid h-8 w-8 place-items-center rounded-lg border border-zinc-200/80 text-ink">
                <Icon name={CATEGORY_ICON[cat]} className="h-4 w-4" />
              </span>
              <h2 id={`cat-${cat}`} className="font-display text-lg font-semibold tracking-[-0.02em]">
                {t(`cat_${cat}` as DictKey)}
              </h2>
              {OPTIONAL_CATEGORIES.includes(cat) && <span className="text-sm text-zinc-500">{t('optional')}</span>}
            </div>
            <p className="mb-4 text-sm leading-[1.6] text-zinc-600">{t(hintKey(cat, caseType))}</p>
            <div className="grid gap-3">
              {list.map((c) => (
                <ComponentCard
                  key={c.id}
                  comp={c}
                  qty={qty[c.id] ?? 0}
                  onInc={() => onInc(c.id)}
                  onDec={() => onDec(c.id)}
                  badge={c.id === recommendedInv?.id ? t('recommended') : undefined}
                  extraChip={c.specs.kwh ? t('gainBackup', { v: round(((c.specs.kwh * BATTERY_USABLE) / basicKw), 1) }) : undefined}
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

/** Segmented category jump, sticky with the stage on desktop and a scroller on mobile. */
export function CategoryTabs() {
  const { t } = useT();
  const reduce = useReducedMotion();
  const [active, setActive] = useState<Category>('panel');
  return (
    <nav aria-label={t('tabsLabel')} className="min-w-0">
      <div className="flex gap-1 overflow-x-auto rounded-xl bg-zinc-100 p-1 [-ms-overflow-style:none] [scrollbar-width:none] lg:grid lg:grid-cols-4 lg:overflow-visible [&::-webkit-scrollbar]:hidden">
        {CATEGORY_ORDER.map((cat) => {
          const on = active === cat;
          return (
            <button
              key={cat}
              type="button"
              aria-current={on ? 'true' : undefined}
              onClick={() => {
                setActive(cat);
                document.getElementById(sectionId(cat))?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
              }}
              className={`ui flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg px-3 text-sm font-medium lg:px-2 ${
                on
                  ? 'border border-zinc-200/80 bg-white text-ink'
                  : 'border border-transparent text-zinc-600 hover:text-ink active:bg-zinc-200/70'
              }`}
            >
              <Icon name={CATEGORY_ICON[cat]} className="h-4 w-4 shrink-0" />
              <span className="whitespace-nowrap lg:whitespace-normal lg:text-center lg:leading-tight">{t(`cat_${cat}` as DictKey)}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
