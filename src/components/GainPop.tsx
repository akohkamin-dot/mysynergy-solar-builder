import { AnimatePresence, motion } from 'framer-motion';
import { useT } from '../i18n/LanguageContext';
import { fmtGain, type Gain } from '../lib/calc';
import type { DictKey } from '../i18n/dict';

export interface Pop extends Gain {
  id: number;
  offset: number;
}

const KEY: Record<Gain['kind'], DictKey> = { peak: 'gainPeak', daily: 'gainDaily', store: 'gainStore', output: 'gainOutput' };

/** 把增益變成文字，負數時把 + 換成 − / gain to text; negative swaps + for − */
export function useGainText() {
  const { t } = useT();
  return (g: Gain) => {
    const s = t(KEY[g.kind], { v: fmtGain(Math.abs(g.value)) });
    return g.value < 0 ? s.replace('+', '−') : s;
  };
}

/** 遊戲化的「+0.47 kW」浮動數字 / game-style floating "+0.47 kW" */
export function GainPops({ pops, onDone, size = 'lg' }: { pops: Pop[]; onDone: (id: number) => void; size?: 'lg' | 'sm' }) {
  const text = useGainText();
  return (
    <AnimatePresence>
      {pops.map((p) => {
        const up = p.value > 0;
        return (
          <motion.div
            key={p.id}
            aria-hidden="true"
            className={`tnum pointer-events-none absolute left-1/2 whitespace-nowrap rounded-full font-display font-semibold ${
              size === 'lg' ? 'px-3 py-2 text-sm sm:text-base' : 'px-2 py-1 text-xs'
            } ${up ? 'bg-amber text-ink' : 'border border-zinc-700 bg-ink text-white'}`}
            style={{ x: '-50%', top: size === 'lg' ? `${30 + p.offset * 9}%` : -6 - p.offset * 26 }}
            initial={{ opacity: 0, y: 12, scale: 0.5 }}
            animate={{ opacity: [0, 1, 1, 0], y: up ? [12, -6, -22, -54] : [0, 6, 14, 30], scale: [0.5, 1.18, 1, 0.94], rotate: up ? [0, -4, 2, 0] : 0 }}
            transition={{ duration: 1.35, times: [0, 0.18, 0.6, 1], delay: p.offset * 0.08, ease: 'easeOut' }}
            onAnimationComplete={() => onDone(p.id)}
          >
            {text(p)}
          </motion.div>
        );
      })}
    </AnimatePresence>
  );
}
