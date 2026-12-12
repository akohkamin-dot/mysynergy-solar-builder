import { AnimatePresence, motion } from 'framer-motion';
import { useLanguage } from '../i18n/LanguageContext';
import type { CaseType } from '../types/solar';

interface CaseTypeSelectorProps {
  value: CaseType | null;
  onChange: (caseType: CaseType) => void;
}

const CASES: CaseType[] = ['residential', 'commercial'];

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true">
      <path
        d="M3.5 8.5 6.5 11.5 12.5 4.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Three modules sitting on the left slope of the residential roof. */
function SlopePanel({ index }: { index: number }) {
  const ax = 164;
  const ay = 176;
  const ux = 0.8315;
  const uy = -0.5547;
  const nx = 0.5547;
  const ny = 0.8315;
  const along = 46 + index * 44;
  const width = 38;
  const height = 18;
  const x0 = ax + ux * along;
  const y0 = ay + uy * along;
  const x1 = x0 + ux * width;
  const y1 = y0 + uy * width;
  const x2 = x1 + nx * height;
  const y2 = y1 + ny * height;
  const x3 = x0 + nx * height;
  const y3 = y0 + ny * height;
  return (
    <g>
      <polygon
        points={`${x0},${y0} ${x1},${y1} ${x2},${y2} ${x3},${y3}`}
        fill="#2F56A8"
        stroke="#B9C8E6"
        strokeWidth="0.8"
      />
      <path
        d={`M${(x0 + x1) / 2} ${(y0 + y1) / 2} L${(x3 + x2) / 2} ${(y3 + y2) / 2} M${(x0 + x3) / 2} ${(y0 + y3) / 2} L${(x1 + x2) / 2} ${(y1 + y2) / 2}`}
        stroke="rgba(200,218,255,0.75)"
        strokeWidth="0.6"
      />
    </g>
  );
}

function Panel({ x, y, width, height }: { x: number; y: number; width: number; height: number }) {
  const mid = y + height / 2;
  return (
    <g>
      <rect x={x} y={y} width={width} height={height} rx="1.2" fill="#2F56A8" stroke="#B9C8E6" strokeWidth="0.8" />
      <path
        d={`M${x} ${mid} H${x + width} M${x + width / 2} ${y} V${y + height}`}
        stroke="rgba(200,218,255,0.7)"
        strokeWidth="0.6"
      />
    </g>
  );
}

function ResidentialArt() {
  return (
    <svg viewBox="0 0 640 280" className="h-40 w-full sm:h-44" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="640" height="280" fill="#1D2D4F" />
      <circle cx="528" cy="58" r="26" fill="#F5A524" />
      <circle cx="528" cy="58" r="48" fill="#F5A524" opacity="0.16" />
      <rect y="236" width="640" height="44" fill="#13203A" />
      <rect x="198" y="172" width="244" height="64" fill="#2A3A5C" />
      <rect x="222" y="190" width="32" height="24" rx="1" fill="#F5A524" opacity="0.9" />
      <rect x="304" y="200" width="36" height="36" fill="#0B1426" />
      <polygon points="164,176 320,72 476,176" fill="#0B1426" />
      <g>
        <SlopePanel index={0} />
        <SlopePanel index={1} />
        <SlopePanel index={2} />
      </g>
    </svg>
  );
}

function CommercialArt() {
  return (
    <svg viewBox="0 0 640 280" className="h-40 w-full sm:h-44" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="640" height="280" fill="#13203A" />
      <circle cx="86" cy="52" r="20" fill="#F5A524" />
      <circle cx="86" cy="52" r="40" fill="#F5A524" opacity="0.14" />
      <rect y="236" width="640" height="44" fill="#0B1426" />
      <rect x="72" y="148" width="496" height="88" fill="#1D2D4F" />
      <rect x="64" y="136" width="512" height="14" fill="#0B1426" />
      <rect x="104" y="184" width="52" height="52" fill="#0B1426" />
      <rect x="188" y="176" width="36" height="22" fill="#F5A524" opacity="0.55" />
      <rect x="234" y="176" width="36" height="22" fill="rgba(255,255,255,0.18)" />
      <rect x="280" y="176" width="36" height="22" fill="#F5A524" opacity="0.35" />
      <rect x="456" y="168" width="80" height="68" fill="#243456" />
      <g>
        <Panel x={92} y={102} width={52} height={34} />
        <Panel x={154} y={102} width={52} height={34} />
        <Panel x={216} y={102} width={52} height={34} />
        <Panel x={278} y={102} width={52} height={34} />
        <Panel x={340} y={102} width={52} height={34} />
        <Panel x={402} y={102} width={52} height={34} />
        <Panel x={464} y={102} width={52} height={34} />
      </g>
    </svg>
  );
}

export function CaseTypeSelector({ value, onChange }: CaseTypeSelectorProps) {
  const { t } = useLanguage();

  return (
    <section aria-labelledby="case-type-title">
      <p className="text-xs font-medium uppercase tracking-[0.18em] text-amber-deep">{t.caseType.kicker}</p>
      <h1 id="case-type-title" className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
        {t.caseType.title}
      </h1>
      <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate">{t.caseType.lead}</p>
      <div role="group" aria-labelledby="case-type-title" className="mt-6 grid gap-4 md:grid-cols-2">
        {CASES.map((id, index) => {
          const copy = t.caseType.options[id];
          const selected = value === id;
          const titleId = `${id}-case-name`;
          const subtitleId = `${id}-case-subtitle`;
          const summaryId = `${id}-case-summary`;
          return (
            <motion.button
              key={id}
              type="button"
              aria-pressed={selected}
              aria-labelledby={`${titleId} ${subtitleId}`}
              aria-describedby={summaryId}
              onClick={() => onChange(id)}
              initial={{ y: 12 }}
              animate={{ y: 0 }}
              transition={{ duration: 0.4, delay: 0.05 + index * 0.08, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.985 }}
              className={`flex h-full flex-col overflow-hidden rounded-3xl border-2 text-left transition-[border-color,background-color,box-shadow] duration-200 ${
                selected
                  ? 'border-amber bg-amber-soft shadow-[0_18px_40px_-28px_rgba(154,91,0,0.7)]'
                  : 'border-line bg-white hover:border-dusk'
              }`}
            >
              {id === 'residential' ? <ResidentialArt /> : <CommercialArt />}
              <span className="flex flex-1 flex-col gap-3 p-5">
                <span className="flex items-start justify-between gap-3">
                  <span className="min-w-0">
                    <span id={titleId} className="block font-display text-2xl font-bold text-ink">
                      {copy.name}
                    </span>
                    <span id={subtitleId} className="mt-1 block text-sm text-slate">
                      {copy.subtitle}
                    </span>
                  </span>
                  <AnimatePresence>
                    {selected && (
                      <motion.span
                        initial={{ opacity: 0, scale: 0.85 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.85 }}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber px-2.5 py-1 text-xs font-medium text-ink"
                      >
                        <CheckIcon />
                        {t.caseType.chosen}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </span>
                <span id={summaryId} className="text-sm leading-relaxed text-slate">
                  {copy.summary}
                </span>
                <span className="mt-auto flex flex-wrap gap-2 pt-1">
                  {copy.points.map((point) => (
                    <span
                      key={point}
                      className={`rounded-full px-2.5 py-1 text-xs ${selected ? 'bg-white text-ink' : 'bg-mist text-slate'}`}
                    >
                      {point}
                    </span>
                  ))}
                </span>
              </span>
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}
