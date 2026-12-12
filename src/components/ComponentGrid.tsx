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
    <div className="space-y-8">
      {CATEGORY_ORDER.map((cat) => {
        const list = componentsFor(caseType, cat);
        if (list.length === 0) return null;
        return (
          <section key={cat} id={sectionId(cat)} aria-labelledby={`cat-${cat}`} className="scroll-mt-[calc(64px+44vh+64px)] lg:scroll-mt-20">
            <div className="mb-1 flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-ink text-amber">
                <Icon name={CATEGORY_ICON[cat]} className="h-[18px] w-[18px]" />
              </span>
              <h2 id={`cat-${cat}`} className="font-display text-xl font-bold">
                {t(`cat_${cat}` as DictKey)}
              </h2>
              {OPTIONAL_CATEGORIES.includes(cat) && <span className="text-sm text-slate">{t('optional')}</span>}
            </div>
            <p className="mb-3 pl-10 text-sm text-slate">{t(hintKey(cat, caseType))}</p>
            <div className="grid gap-2.5">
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

/** 手機上的類別快捷列 / quick category tabs for phones */
export function CategoryTabs() {
  const { t } = useT();
  return (
    <nav aria-label={t('tabsLabel')} className="-mx-1 mt-2 flex gap-2 overflow-x-auto px-1 pb-0.5 lg:hidden">
      {CATEGORY_ORDER.map((cat) => (
        <button
          key={cat}
          type="button"
          onClick={() => document.getElementById(sectionId(cat))?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          className="flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full bg-white px-3 text-[13px] font-medium ring-1 ring-line"
        >
          <Icon name={CATEGORY_ICON[cat]} className="h-4 w-4 text-amber-deep" />
          {t(`cat_${cat}` as DictKey)}
        </button>
      ))}
    </nav>
  );
}
