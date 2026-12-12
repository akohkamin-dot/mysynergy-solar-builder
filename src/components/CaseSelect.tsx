import { motion, useReducedMotion } from 'framer-motion';
import { CASE_TYPES, type CaseType } from '../config/components';
import { useT } from '../i18n/LanguageContext';

function HouseArt() {
  return (
    <svg viewBox="0 0 160 100" className="h-full w-full" aria-hidden="true">
      <circle cx="128" cy="22" r="8" fill="#F59E0B" />
      <path d="M30 52 L80 24 L130 52 Z" fill="#3F3F46" />
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M${52 + i * 14} 44 l12 -7 l0 8 l-12 7 Z`} fill="#18181B" stroke={i === 3 ? '#F59E0B' : '#A1A1AA'} strokeWidth="0.8" />
      ))}
      <rect x="40" y="52" width="80" height="36" fill="#FFFFFF" stroke="#E4E4E7" />
      <rect x="72" y="66" width="16" height="22" fill="#18181B" />
      <rect x="48" y="60" width="16" height="12" fill="#E4E4E7" />
      <rect x="96" y="60" width="16" height="12" fill="#F59E0B" />
      <line x1="8" y1="88" x2="152" y2="88" stroke="#E4E4E7" strokeWidth="1" />
    </svg>
  );
}

function FactoryArt() {
  return (
    <svg viewBox="0 0 160 100" className="h-full w-full" aria-hidden="true">
      <circle cx="140" cy="16" r="7" fill="#F59E0B" />
      <path d="M8 50 L40 36 L40 50 L72 36 L72 50 L104 36 L104 50 L136 36 L136 50 L152 50 L152 88 L8 88 Z" fill="#FFFFFF" stroke="#E4E4E7" />
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M${10 + i * 32} 49 L${38 + i * 32} 37 L${38 + i * 32} 41 L${10 + i * 32} 53 Z`} fill="#18181B" stroke={i === 0 ? '#F59E0B' : '#A1A1AA'} strokeWidth="0.6" />
      ))}
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={22 + i * 44} y="62" width="28" height="26" fill="#18181B" />
          {[0, 1, 2, 3].map((j) => (
            <rect key={j} x={22 + i * 44} y={66 + j * 5} width="28" height="1" fill="#3F3F46" />
          ))}
        </g>
      ))}
      <line x1="8" y1="88" x2="152" y2="88" stroke="#E4E4E7" strokeWidth="1" />
    </svg>
  );
}

export function CaseSelect({ onPick }: { onPick: (c: CaseType) => void }) {
  const { t } = useT();
  const reduce = useReducedMotion();
  const cases: { id: CaseType; title: string; desc: string; Art: () => JSX.Element }[] = [
    { id: 'residential', title: t('residential'), desc: t('residentialDesc'), Art: HouseArt },
    { id: 'commercial', title: t('commercial'), desc: t('commercialDesc'), Art: FactoryArt },
  ];
  return (
    <section className="mx-auto max-w-5xl px-4 pb-16 pt-8 sm:px-6 sm:pb-24 sm:pt-16">
      <h1 className="max-w-[16ch] font-display text-3xl font-semibold leading-[1.15] tracking-[-0.02em] text-ink sm:text-5xl">{t('chooseTitle')}</h1>
      <p className="mt-3 max-w-xl text-sm leading-[1.6] text-zinc-600 sm:mt-4 sm:text-base">{t('chooseSub')}</p>
      <div className="mt-8 grid gap-4 sm:mt-12 sm:grid-cols-2 sm:gap-6">
        {cases.map(({ id, title, desc, Art }, i) => {
          const [min, max] = CASE_TYPES[id].kwpRange;
          return (
            <motion.button
              key={id}
              type="button"
              onClick={() => onPick(id)}
              initial={reduce ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: reduce ? 0 : 0.06 * i, duration: 0.2, ease: 'easeOut' }}
              className="ui group flex min-h-11 flex-col overflow-hidden rounded-2xl border border-zinc-200/80 bg-white text-left hover:-translate-y-0.5 hover:border-zinc-300 active:translate-y-0 active:bg-zinc-50"
            >
              <div className="border-b border-zinc-200/80 bg-zinc-50 px-6 py-4 sm:py-6">
                <div className="h-28 sm:aspect-[16/9] sm:h-auto">
                  <Art />
                </div>
              </div>
              <div className="flex flex-1 items-end justify-between gap-4 p-4 sm:p-6">
                <div className="min-w-0">
                  <div className="font-display text-xl font-semibold tracking-[-0.02em] sm:text-2xl">{title}</div>
                  <div className="mt-2 text-sm leading-[1.6] text-zinc-600">{desc}</div>
                  <div className="tnum mt-3 inline-block rounded-full border border-amber-line bg-amber-soft px-3 py-1 text-sm font-medium text-amber-deep">
                    {t('rangeLabel', { min, max })}
                  </div>
                </div>
                <span
                  className="ui grid h-11 w-11 shrink-0 place-items-center rounded-full border border-zinc-200/80 text-ink group-hover:border-ink group-hover:bg-ink group-hover:text-white"
                  aria-hidden="true"
                >
                  <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.75">
                    <path d="M7 4l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </div>
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}
