import { motion } from 'framer-motion';
import { useLanguage } from '../i18n/LanguageContext';

interface StepBarProps {
  /** Index of the step the shell is on. Feature 1 stays on the case type. */
  activeIndex?: number;
  /** Last step index that is already complete, or -1 when nothing is complete. */
  completeThrough?: number;
}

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

export function StepBar({ activeIndex = 0, completeThrough = -1 }: StepBarProps) {
  const { t } = useLanguage();
  const labels = t.steps.labels;
  const fraction = (completeThrough + 1) / labels.length;
  const shown = Math.max(fraction, 0.1);
  const progress = t.steps.progress
    .replace('{current}', String(activeIndex + 1))
    .replace('{total}', String(labels.length));

  return (
    <div>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <p className="text-sm font-medium text-ink">{labels[activeIndex]}</p>
        <p className="tnum text-xs text-slate">{progress}</p>
      </div>
      <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
        <motion.div
          className="h-full rounded-full bg-amber"
          initial={false}
          animate={{ width: `${shown * 100}%` }}
          transition={{ type: 'spring', stiffness: 260, damping: 30 }}
        />
      </div>
      <ol aria-label={t.steps.aria} className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {labels.map((label, index) => {
          const done = index <= completeThrough;
          const current = index === activeIndex;
          const stateLabel = done ? t.steps.done : current ? t.steps.current : t.steps.upcoming;
          return (
            <motion.li
              key={index}
              initial={{ y: 8 }}
              animate={{ y: 0 }}
              transition={{ duration: 0.35, delay: index * 0.04 }}
              aria-current={current ? 'step' : undefined}
              className={`flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 ${
                done
                  ? 'border-amber bg-amber-soft'
                  : current
                    ? 'border-amber bg-white'
                    : 'border-line bg-white/80'
              }`}
            >
              <span
                className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-medium ${
                  done || current ? 'bg-amber text-ink' : 'bg-mist text-slate'
                }`}
              >
                {done ? <CheckIcon /> : index + 1}
              </span>
              <span className="min-w-0">
                <span className="sr-only">{stateLabel}</span>
                <span className={`block truncate text-sm ${current || done ? 'font-medium text-ink' : 'text-slate'}`}>
                  {label}
                </span>
              </span>
            </motion.li>
          );
        })}
      </ol>
    </div>
  );
}
