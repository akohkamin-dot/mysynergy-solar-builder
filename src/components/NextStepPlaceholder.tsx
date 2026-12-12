import { AnimatePresence, motion } from 'framer-motion';
import { useLanguage } from '../i18n/LanguageContext';
import type { CaseType } from '../types/solar';

interface NextStepPlaceholderProps {
  caseType: CaseType | null;
}

function SlotOnSlope({ index }: { index: number }) {
  const ax = 70;
  const ay = 250;
  const ux = 0.8843;
  const uy = -0.4669;
  const nx = 0.4669;
  const ny = 0.8843;
  const along = 48 + index * 48;
  const width = 40;
  const height = 20;
  const inset = 8;
  const x0 = ax + ux * along + nx * inset;
  const y0 = ay + uy * along + ny * inset;
  const x1 = x0 + ux * width;
  const y1 = y0 + uy * width;
  const x2 = x1 + nx * height;
  const y2 = y1 + ny * height;
  const x3 = x0 + nx * height;
  const y3 = y0 + ny * height;
  return (
    <polygon
      points={`${x0},${y0} ${x1},${y1} ${x2},${y2} ${x3},${y3}`}
      fill="none"
      stroke="#F5A524"
      strokeWidth="1.6"
      strokeDasharray="5 4"
    />
  );
}

function RoofSketch({ caseType }: { caseType: CaseType | null }) {
  const flat = caseType === 'commercial';
  const slots = caseType !== null;
  return (
    <svg viewBox="0 0 640 360" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="640" height="360" fill="#13203A" />
      <circle cx="548" cy="62" r="22" fill="#F5A524" />
      <circle cx="548" cy="62" r="46" fill="#F5A524" opacity="0.14" />
      {flat ? (
        <g>
          <rect x="56" y="196" width="528" height="12" fill="#0B1426" />
          <rect x="56" y="208" width="528" height="86" fill="#2C4068" />
          <rect x="88" y="232" width="48" height="62" fill="#0B1426" />
          {slots &&
            [0, 1, 2, 3, 4, 5, 6, 7].map((index) => (
              <rect
                key={index}
                x={72 + index * 62}
                y="156"
                width="48"
                height="38"
                rx="2"
                fill="none"
                stroke="#F5A524"
                strokeWidth="1.6"
                strokeDasharray="5 4"
              />
            ))}
        </g>
      ) : (
        <g>
          <polygon points="70,250 320,118 570,250" fill="#1D2D4F" stroke="#DCE2EA" strokeWidth="2" />
          <polygon points="168,250 320,176 472,250" fill="#3E5580" />
          {slots &&
            [0, 1, 2, 3].map((index) => (
              <SlotOnSlope key={index} index={index} />
            ))}
        </g>
      )}
    </svg>
  );
}

export function NextStepPlaceholder({ caseType }: NextStepPlaceholderProps) {
  const { t } = useLanguage();
  const status =
    caseType === 'residential' ? t.next.readyResidential : caseType === 'commercial' ? t.next.readyCommercial : t.next.locked;

  return (
    <section aria-labelledby="next-step-title" className="rounded-3xl border border-dashed border-line bg-white/75 p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-amber-deep">{t.next.kicker}</p>
        <span className="rounded-full border border-line bg-white px-2.5 py-1 text-xs font-medium text-slate">{t.next.badge}</span>
      </div>
      <h2 id="next-step-title" className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
        {t.next.title}
      </h2>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate sm:text-base">{t.next.body}</p>
      <p role="status" className="mt-4 text-sm font-medium text-ink">
        {status}
      </p>
      <motion.div
        className="mt-5 grid gap-4 lg:grid-cols-[minmax(16rem,22rem)_1fr]"
        initial={false}
        animate={{ opacity: caseType ? 1 : 0.62 }}
        transition={{ duration: 0.3 }}
      >
        <div className="rounded-2xl border border-line bg-white p-4">
          <h3 className="text-sm font-medium text-ink">{t.next.componentsTitle}</h3>
          <p className="mt-1 text-xs leading-relaxed text-slate">{t.next.componentsHint}</p>
          <ul className="mt-4 space-y-2">
            {t.next.rows.map((row) => (
              <li key={row} className="flex items-center justify-between rounded-xl bg-mist px-3 py-2.5">
                <span className="text-sm text-ink">{row}</span>
                <span className="tnum text-sm text-slate" aria-hidden="true">
                  —
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="overflow-hidden rounded-2xl bg-navy">
          <div className="relative h-52 sm:h-56">
            <AnimatePresence mode="wait">
              <motion.div
                key={caseType ?? 'empty'}
                className="absolute inset-0"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
              >
                <RoofSketch caseType={caseType} />
              </motion.div>
            </AnimatePresence>
          </div>
          <div className="px-4 py-3">
            <p className="text-sm font-medium text-white">{t.next.roofTitle}</p>
            <p className="mt-0.5 text-xs text-white/70">{t.next.roofHint}</p>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
