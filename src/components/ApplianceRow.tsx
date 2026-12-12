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
    <div className="relative border-t border-white/10 bg-ink/60 px-4 pb-3 pt-2.5 sm:px-6">
      <AnimatePresence>
        {pop && (
          <motion.div
            key={pop.id}
            role="status"
            className="pointer-events-none absolute -top-5 left-1/2 z-10 whitespace-nowrap rounded-full bg-amber px-3.5 py-1.5 font-display text-sm font-bold text-ink shadow-lg"
            style={{ x: '-50%' }}
            initial={{ opacity: 0, y: 10, scale: 0.6 }}
            animate={{ opacity: 1, y: -8, scale: 1 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ type: 'spring', stiffness: 520, damping: 22 }}
          >
            {t('unlocked', { name: pop.name })}
          </motion.div>
        )}
      </AnimatePresence>
      <div className="flex items-baseline justify-between gap-3 text-xs">
        <span className="text-white/60">{t('appTitle')}</span>
        {impact.aircons > 0 && <span className="tnum font-medium text-amber">{t('aircons', { n: impact.aircons })}</span>}
      </div>
      <ul className="mt-2 flex justify-between gap-1">
        {impact.appliances.map((a, i) => {
          const on = i < impact.unlocked;
          return (
            <li key={a.id} className="min-w-0 flex-1">
              <motion.button
                type="button"
                onClick={() => setPicked((p) => (p === i ? null : i))}
                aria-pressed={picked === i}
                aria-label={t(on ? 'apOn' : 'apOff', { name: l(a.name), kw: a.kw })}
                animate={on ? { scale: [1, 1.3, 1] } : { scale: 1 }}
                transition={{ duration: 0.45 }}
                className={`mx-auto grid aspect-square w-full max-w-[38px] place-items-center rounded-xl transition-colors duration-300 ${
                  on ? 'bg-amber/15 text-amber ring-1 ring-amber/50' : 'bg-white/[0.05] text-white/40'
                } ${picked === i ? 'outline outline-2 outline-offset-2 outline-white/80' : ''}`}
              >
                <Icon name={a.icon} className="h-[60%] w-[60%]" />
              </motion.button>
            </li>
          );
        })}
      </ul>
      <div className="tnum mt-2 truncate text-xs text-white/60" aria-live="polite">
        {picked !== null && impact.appliances[picked]
          ? t(picked < impact.unlocked ? 'apOn' : 'apOff', { name: l(impact.appliances[picked].name), kw: impact.appliances[picked].kw })
          : none ? t('noPeak') : impact.next ? t('nextUnlock', { name: l(impact.next.appliance.name), kw: fmtGain(impact.next.needKw) }) : t('allUnlocked')}
      </div>
    </div>
  );
}
