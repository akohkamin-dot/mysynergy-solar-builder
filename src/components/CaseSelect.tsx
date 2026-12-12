import { motion } from 'framer-motion';
import { CASE_TYPES, type CaseType } from '../config/components';
import { useT } from '../i18n/LanguageContext';

function HouseArt() {
  return (
    <svg viewBox="0 0 160 100" className="h-full w-full" aria-hidden="true">
      <circle cx="128" cy="24" r="12" fill="#F5A524" />
      <path d="M30 52 L80 22 L130 52 Z" fill="#2A3A5C" />
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M${52 + i * 14} ${43 - i * 0} l12 -7 l0 9 l-12 7 Z`} fill="#1B3266" stroke="#8FA3C7" strokeWidth="0.8" />
      ))}
      <rect x="40" y="52" width="80" height="38" fill="#E7EBF1" />
      <rect x="72" y="66" width="16" height="24" fill="#13203A" />
      <rect x="48" y="60" width="16" height="12" fill="#13203A" opacity=".6" />
      <rect x="96" y="60" width="16" height="12" fill="#13203A" opacity=".6" />
      <rect x="0" y="90" width="160" height="10" fill="#1D2D4F" />
    </svg>
  );
}

function FactoryArt() {
  return (
    <svg viewBox="0 0 160 100" className="h-full w-full" aria-hidden="true">
      <circle cx="138" cy="18" r="10" fill="#F5A524" />
      <path d="M8 50 L40 36 L40 50 L72 36 L72 50 L104 36 L104 50 L136 36 L136 50 L152 50 L152 90 L8 90 Z" fill="#E7EBF1" />
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M${10 + i * 32} 49 L${38 + i * 32} 37 L${38 + i * 32} 41 L${10 + i * 32} 53 Z`} fill="#1B3266" stroke="#8FA3C7" strokeWidth="0.6" />
      ))}
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={22 + i * 44} y="62" width="28" height="28" fill="#13203A" />
          {[0, 1, 2, 3].map((j) => (
            <rect key={j} x={22 + i * 44} y={65 + j * 6} width="28" height="1.2" fill="#2A3A5C" />
          ))}
        </g>
      ))}
      <rect x="0" y="90" width="160" height="10" fill="#1D2D4F" />
    </svg>
  );
}

export function CaseSelect({ onPick }: { onPick: (c: CaseType) => void }) {
  const { t } = useT();
  const cases: { id: CaseType; title: string; desc: string; Art: () => JSX.Element }[] = [
    { id: 'residential', title: t('residential'), desc: t('residentialDesc'), Art: HouseArt },
    { id: 'commercial', title: t('commercial'), desc: t('commercialDesc'), Art: FactoryArt },
  ];
  return (
    <section className="mx-auto max-w-4xl px-4 pb-16 pt-8 sm:pt-16">
      <h1 className="max-w-[18ch] font-display text-4xl font-bold leading-[1.1] tracking-tight sm:text-6xl">{t('chooseTitle')}</h1>
      <p className="mt-4 max-w-[52ch] text-base leading-relaxed text-slate sm:text-lg">{t('chooseSub')}</p>
      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        {cases.map(({ id, title, desc, Art }, i) => {
          const [min, max] = CASE_TYPES[id].kwpRange;
          return (
            <motion.button
              key={id}
              type="button"
              onClick={() => onPick(id)}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08 * i, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              whileTap={{ scale: 0.98 }}
              className="group flex flex-col overflow-hidden rounded-[22px] bg-white text-left ring-1 ring-line transition-shadow hover:ring-2 hover:ring-ink"
            >
              <div className="aspect-[16/9] bg-navy p-6">
                <Art />
              </div>
              <div className="flex flex-1 items-end justify-between gap-4 p-5 sm:p-6">
                <div>
                  <div className="font-display text-2xl font-bold">{title}</div>
                  <div className="mt-1 text-sm text-slate">{desc}</div>
                  <div className="tnum mt-3 inline-block rounded-full bg-amber-soft px-3 py-1 text-sm font-medium text-amber-deep">
                    {t('rangeLabel', { min, max })}
                  </div>
                </div>
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ink text-amber transition-transform group-hover:translate-x-1" aria-hidden="true">
                  <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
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
