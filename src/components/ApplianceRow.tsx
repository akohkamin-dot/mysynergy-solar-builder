import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { useT } from '../i18n/LanguageContext';
import { fmtGain } from '../lib/calc';
import type { Impact } from '../lib/impact';
import { Icon } from './Icon';

/** 大太陽時可帶動的電器，一個個點亮 / appliances that light up as peak power grows */
export function ApplianceRow({ impact }: { impact: Impact }) {
  const { t, l } = useT();
  const prev = useRef(impact.unlocked);
  const [pop, setPop] = useState<{ id: number; name: string } | null>(null);
  const [picked, setPicked] = useState<number | null>(null);

  useEffect(() => {
    const before = prev.current;
    prev.current = impact.unlocked;
    if (impact.unlocked > before) {
      const a = impact.appliances[impact.unlocked - 1];
      setPop({ id: Date.now(), name: l(a.name) });
      const tm = setTimeout(() => setPop(null), 1700);
      return () => clearTimeout(tm);
    }
  }, [impact.unlocked, impact.appliances, l]);

  const none = impact.peakKw <= 0;
  return (
    <div className="relative min-w-0 border-t border-zinc-200/80 bg-zinc-50 px-4 pb-2 pt-2 sm:px-6">
      <AnimatePresence>
        {pop && (
          <motion.div
            key={pop.id}
            role="status"
            className="pointer-events-none absolute -top-4 left-1/2 z-10 whitespace-nowrap rounded-full border border-amber-line bg-amber px-3 py-1 font-display text-sm font-semibold text-ink"
            style={{ x: '-50%' }}
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: -4, scale: 1 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
            {t('unlocked', { name: pop.name })}
          </motion.div>
        )}
      </AnimatePresence>
      <div className="flex items-baseline justify-between gap-3 text-xs">
        <span className="text-zinc-500">{t('appTitle')}</span>
        {impact.aircons > 0 && <span className="tnum font-medium text-amber-deep">{t('aircons', { n: impact.aircons })}</span>}
      </div>
      <ul className="mt-2 flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {impact.appliances.map((a, i) => {
          const on = i < impact.unlocked;
          return (
            <li key={a.id} className="shrink-0">
              <motion.button
                type="button"
                onClick={() => setPicked((p) => (p === i ? null : i))}
                aria-pressed={picked === i}
                aria-label={t(on ? 'apOn' : 'apOff', { name: l(a.name), kw: a.kw })}
                animate={on ? { scale: [1, 1.08, 1] } : { scale: 1 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
                className={`ui grid h-11 w-11 place-items-center rounded-xl active:scale-95 ${
                  on ? 'bg-amber-soft text-amber-deep' : 'bg-white text-zinc-400 hover:text-zinc-600'
                } ${picked === i ? 'ring-2 ring-ink' : on ? 'ring-1 ring-amber-line' : 'ring-1 ring-zinc-200/80'}`}
              >
                <Icon name={a.icon} className="h-5 w-5" />
              </motion.button>
            </li>
          );
        })}
      </ul>
      <div className="tnum mt-2 truncate text-xs leading-[1.6] text-zinc-500" aria-live="polite">
        {picked !== null && impact.appliances[picked]
          ? t(picked < impact.unlocked ? 'apOn' : 'apOff', { name: l(impact.appliances[picked].name), kw: impact.appliances[picked].kw })
          : none
            ? t('noPeak')
            : impact.next
              ? t('nextUnlock', { name: l(impact.next.appliance.name), kw: fmtGain(impact.next.needKw) })
              : t('allUnlocked')}
      </div>
    </div>
  );
}
