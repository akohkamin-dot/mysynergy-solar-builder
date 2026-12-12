import { motion } from 'framer-motion';

export interface Flyer {
  id: number;
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  delay: number;
}

/** 元件小方塊沿弧線飛進報價單圖示 / little panel chips arc into the quote icon */
export function FlyToCart({ flyers, onDone }: { flyers: Flyer[]; onDone: (id: number) => void }) {
  return (
    <div className="pointer-events-none fixed inset-0 z-40" aria-hidden="true">
      {flyers.map((f) => (
        <motion.div
          key={f.id}
          className="pv-cell-hi absolute left-0 top-0 h-6 w-4 rounded-[2px]"
          initial={{ x: f.sx, y: f.sy, scale: 1, opacity: 1, rotate: 0 }}
          animate={{
            x: [f.sx, (f.sx + f.tx) / 2, f.tx],
            y: [f.sy, Math.min(f.sy, f.ty) - 120, f.ty],
            scale: [1, 1.15, 0.35],
            rotate: [0, -25, -60],
            opacity: [1, 1, 0.6],
          }}
          transition={{ duration: 0.75, delay: f.delay, ease: [0.45, 0, 0.55, 1], times: [0, 0.45, 1] }}
          onAnimationComplete={() => onDone(f.id)}
        />
      ))}
    </div>
  );
}
