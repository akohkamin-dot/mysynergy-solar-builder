import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CASE_TYPES, type CaseType } from '../config/components';
import type { Summary } from '../lib/calc';

type Pt = [number, number];
interface Geo {
  roof: { tl: Pt; tr: Pt; bl: Pt; br: Pt };
  wall: { x: number; y: number; w: number; h: number };
  groundY: number;
  equipX: number;
}

const W = 440;
const H = 250;
const GEO: Record<CaseType, Geo> = {
  residential: { roof: { tl: [112, 80], tr: [262, 80], bl: [70, 150], br: [304, 150] }, wall: { x: 88, y: 150, w: 198, h: 78 }, groundY: 228, equipX: 312 },
  commercial: { roof: { tl: [40, 108], tr: [298, 108], bl: [12, 160], br: [326, 160] }, wall: { x: 22, y: 160, w: 294, h: 68 }, groundY: 228, equipX: 334 },
};

const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** 屋頂上 (u,v) 的點，u 左→右，v 遠→近 / point on the roof plane */
function onRoof(g: Geo, u: number, v: number): Pt {
  return lerp(lerp(g.roof.tl, g.roof.tr, u), lerp(g.roof.bl, g.roof.br, u), v);
}
const poly = (pts: Pt[]) => pts.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ');

const DROP = { type: 'spring', stiffness: 360, damping: 14, mass: 0.9 } as const;

interface Props {
  caseType: CaseType;
  summary: Summary;
  /** 0–1，用來控制太陽亮度和電流速度 / drives sun glow and flow speed */
  intensity: number;
}

export function Scene({ caseType, summary, intensity }: Props) {
  const reduce = useReducedMotion();
  const g = GEO[caseType];
  const cfg = CASE_TYPES[caseType];
  const cols = cfg.roofCols;
  const rows = cfg.roofSlots / cols;

  // ── 板子格子 / panel tiles ──
  const tiles: { key: string; hi: boolean }[] = [];
  for (const { comp, qty } of summary.items.filter((i) => i.comp.category === 'panel')) {
    const n = Math.ceil(qty / cfg.panelsPerTile);
    for (let i = 0; i < n; i++) tiles.push({ key: `${comp.id}-${i}`, hi: comp.tier > 1 });
  }
  const overflow = Math.max(0, tiles.length - cfg.roofSlots);

  const gu = 0.006;
  const gv = 0.035;
  const slotPoly = (slot: number) => {
    const r = rows - 1 - Math.floor(slot / cols); // 從屋簷那一排開始鋪 / fill from the eave row
    const c = slot % cols;
    const u0 = c / cols + gu;
    const u1 = (c + 1) / cols - gu;
    const v0 = r / rows + gv;
    const v1 = (r + 1) / rows - gv;
    return { u0, u1, v0, v1, pts: [onRoof(g, u0, v0), onRoof(g, u1, v0), onRoof(g, u1, v1), onRoof(g, u0, v1)] as Pt[] };
  };

  // ── 設備 / equipment ──
  const inverters = summary.items.filter((i) => i.comp.category === 'inverter');
  const invUnits = inverters.flatMap(({ comp, qty }) => Array.from({ length: qty }, (_, i) => `${comp.id}-${i}`));
  const invShown = invUnits.slice(0, 3);
  const batteryPacks = summary.items.filter((i) => i.comp.category === 'battery').reduce((s, i) => s + i.qty, 0);
  const cellsShown = Math.min(batteryPacks, 10);
  const ctrlUnits = summary.items
    .filter((i) => i.comp.category === 'controller')
    .flatMap(({ comp, qty }) => Array.from({ length: Math.min(qty, 2) }, (_, i) => `${comp.id}-${i}`))
    .slice(0, 3);

  const invW = 20;
  const invH = 30;
  const invY = g.groundY - invH;
  const rackX = g.equipX + 78;
  const rackW = 26;
  const cellH = 7;
  const cellGap = 1.6;

  const hasPanels = tiles.length > 0;
  const hasInverter = invUnits.length > 0;
  const flowing = hasPanels && hasInverter;
  const flowDur = `${(2.2 - 1.7 * intensity).toFixed(2)}s`;

  const roofOut = onRoof(g, 0.97, 0.98);
  const invTop: Pt = [g.equipX + invW / 2, invY];
  const pathRoof = `M ${roofOut[0]} ${roofOut[1]} C ${roofOut[0] + 18} ${roofOut[1] + 2}, ${invTop[0]} ${roofOut[1] + 6}, ${invTop[0]} ${invTop[1]}`;
  const houseY = g.groundY - 16;
  const pathHouse = `M ${g.equipX} ${houseY} L ${g.wall.x + g.wall.w - 2} ${houseY}`;
  const invRight = g.equipX + Math.max(1, invShown.length) * 24 - 4;
  const batY = g.groundY - 12;
  const pathBattery = `M ${invRight} ${batY} L ${rackX} ${batY}`;

  const lit = flowing;
  const sunGlow = 0.25 + 0.75 * intensity;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" preserveAspectRatio="xMidYMax meet" role="img" aria-hidden="true">
      <defs>
        <linearGradient id="pv" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4A74C9" />
          <stop offset="1" stopColor="#21438A" />
        </linearGradient>
        <linearGradient id="pvHi" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#35589F" />
          <stop offset="1" stopColor="#152C66" />
        </linearGradient>
        <radialGradient id="sunGlow">
          <stop offset="0" stopColor="#F5A524" stopOpacity="0.9" />
          <stop offset="0.35" stopColor="#F5A524" stopOpacity="0.32" />
          <stop offset="1" stopColor="#F5A524" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1D2D4F" />
          <stop offset="1" stopColor="#13203A" />
        </linearGradient>
      </defs>

      {/* 太陽 / sun */}
      <motion.circle cx={398} cy={34} r={90} fill="url(#sunGlow)" animate={{ opacity: sunGlow }} transition={{ duration: 0.8 }} />
      <g className="sun-rays" style={{ transformOrigin: '398px 34px' }}>
        {Array.from({ length: 10 }).map((_, i) => {
          const a = (i / 10) * Math.PI * 2;
          return (
            <line
              key={i}
              x1={398 + Math.cos(a) * 24}
              y1={34 + Math.sin(a) * 24}
              x2={398 + Math.cos(a) * 31}
              y2={34 + Math.sin(a) * 31}
              stroke="#F5A524"
              strokeWidth="2.4"
              strokeLinecap="round"
              opacity={0.35 + 0.55 * intensity}
            />
          );
        })}
      </g>
      <circle cx={398} cy={34} r={17} fill="#F5A524" />

      {/* 地面 / ground */}
      <rect x={0} y={g.groundY} width={W} height={H - g.groundY} fill="url(#ground)" />
      <line x1={0} y1={g.groundY} x2={W} y2={g.groundY} stroke="#2E4270" strokeWidth="1" />

      {/* 牆 / wall */}
      <rect x={g.wall.x} y={g.wall.y} width={g.wall.w} height={g.wall.h} fill="#E7EBF1" />
      <rect x={g.wall.x} y={g.wall.y} width={g.wall.w} height={4} fill="#C9D2DF" />
      {caseType === 'residential' ? (
        <>
          <rect x={g.wall.x + g.wall.w / 2 - 15} y={g.groundY - 40} width={30} height={40} rx={2} fill="#13203A" />
          {[g.wall.x + 22, g.wall.x + g.wall.w - 62].map((x) => (
            <motion.rect key={x} x={x} y={g.wall.y + 18} width={40} height={24} rx={2} animate={{ fill: lit ? '#F7C66A' : '#2A3A5C' }} transition={{ duration: 0.6 }} />
          ))}
        </>
      ) : (
        <>
          {[0, 1, 2].map((i) => {
            const dw = 56;
            const x = g.wall.x + 26 + i * ((g.wall.w - 52 - dw) / 2);
            return (
              <g key={i}>
                <rect x={x} y={g.groundY - 40} width={dw} height={40} fill="#13203A" />
                {Array.from({ length: 6 }).map((_, j) => (
                  <rect key={j} x={x} y={g.groundY - 37 + j * 6.4} width={dw} height={1.2} fill="#2A3A5C" />
                ))}
              </g>
            );
          })}
          <motion.rect x={g.wall.x + 16} y={g.wall.y + 10} width={g.wall.w - 32} height={8} rx={2} animate={{ fill: lit ? '#F7C66A' : '#2A3A5C' }} transition={{ duration: 0.6 }} />
        </>
      )}

      {/* 屋頂 / roof */}
      <polygon points={poly([g.roof.tl, g.roof.tr, g.roof.br, g.roof.bl])} fill="#2A3A5C" />
      <line x1={g.roof.tl[0]} y1={g.roof.tl[1]} x2={g.roof.tr[0]} y2={g.roof.tr[1]} stroke="#4A5D85" strokeWidth="2" />
      <line x1={g.roof.bl[0] - 2} y1={g.roof.bl[1]} x2={g.roof.br[0] + 2} y2={g.roof.br[1]} stroke="#1A2640" strokeWidth="3" />
      {Array.from({ length: cfg.roofSlots }).map((_, slot) => (
        <polygon key={`s${slot}`} points={poly(slotPoly(slot).pts)} fill="rgba(255,255,255,0.025)" stroke="rgba(255,255,255,0.09)" strokeWidth="0.6" strokeDasharray="2 2" />
      ))}
      <AnimatePresence>
        {tiles.slice(0, cfg.roofSlots).map((tile, slot) => {
          const { u0, u1, v0, v1, pts } = slotPoly(slot);
          const um = (u0 + u1) / 2;
          const a = onRoof(g, um, v0);
          const b = onRoof(g, um, v1);
          const h1 = [onRoof(g, u0, v0 + (v1 - v0) / 3), onRoof(g, u1, v0 + (v1 - v0) / 3)];
          const h2 = [onRoof(g, u0, v0 + (2 * (v1 - v0)) / 3), onRoof(g, u1, v0 + (2 * (v1 - v0)) / 3)];
          return (
            <motion.g
              key={tile.key}
              initial={reduce ? { opacity: 0 } : { y: -90, opacity: 0 }}
              animate={reduce ? { opacity: 1 } : { y: 0, opacity: 1 }}
              exit={reduce ? { opacity: 0 } : { y: -18, opacity: 0, transition: { duration: 0.18 } }}
              transition={reduce ? { duration: 0.2 } : { y: DROP, opacity: { duration: 0.1 } }}
            >
              <polygon points={poly(pts)} fill={tile.hi ? 'url(#pvHi)' : 'url(#pv)'} stroke={tile.hi ? '#F5A524' : '#BCCBE8'} strokeWidth="0.7" />
              <g stroke="rgba(210,225,255,0.38)" strokeWidth="0.45">
                <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />
                <line x1={h1[0][0]} y1={h1[0][1]} x2={h1[1][0]} y2={h1[1][1]} />
                <line x1={h2[0][0]} y1={h2[0][1]} x2={h2[1][0]} y2={h2[1][1]} />
              </g>
            </motion.g>
          );
        })}
      </AnimatePresence>
      {overflow > 0 && (
        <g>
          <rect x={g.roof.tr[0] - 34} y={g.roof.tr[1] - 18} width={42} height={15} rx={7.5} fill="#F5A524" />
          <text x={g.roof.tr[0] - 13} y={g.roof.tr[1] - 7.5} textAnchor="middle" fontSize="11" fontWeight="700" fill="#0B1426">
            +{overflow * cfg.panelsPerTile}
          </text>
        </g>
      )}

      {/* 電流 / energy flow */}
      {flowing && (
        <g fill="none" strokeLinecap="round">
          <path d={pathRoof} stroke="rgba(245,165,36,0.22)" strokeWidth="3" />
          <path d={pathRoof} stroke="#F5A524" strokeWidth="2" className="flow" style={{ animationDuration: flowDur }} />
          <path d={pathHouse} stroke="rgba(245,165,36,0.22)" strokeWidth="3" />
          <path d={pathHouse} stroke="#F5A524" strokeWidth="2" className="flow" style={{ animationDuration: flowDur }} />
          {cellsShown > 0 && (
            <>
              <path d={pathBattery} stroke="rgba(245,165,36,0.22)" strokeWidth="3" />
              <path d={pathBattery} stroke="#F5A524" strokeWidth="2" className="flow" style={{ animationDuration: flowDur }} />
            </>
          )}
        </g>
      )}

      {/* 控制器 / controllers */}
      <AnimatePresence>
        {ctrlUnits.map((k, i) => (
          <motion.g
            key={k}
            initial={reduce ? { opacity: 0 } : { y: -120, opacity: 0 }}
            animate={reduce ? { opacity: 1 } : { y: 0, opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={reduce ? { duration: 0.2 } : { y: DROP, opacity: { duration: 0.1 } }}
          >
            <rect x={g.equipX + i * 19} y={invY - 26} width={15} height={18} rx={2.5} fill="#2A3A5C" stroke="#4A5D85" strokeWidth="0.8" />
            <circle cx={g.equipX + i * 19 + 7.5} cy={invY - 13} r={1.8} fill="#F5A524" />
            <rect x={g.equipX + i * 19 + 3.5} y={invY - 22} width={8} height={2} rx={1} fill="rgba(255,255,255,0.5)" />
          </motion.g>
        ))}
      </AnimatePresence>

      {/* 逆變器 / inverters */}
      <AnimatePresence>
        {invShown.map((k, i) => (
          <motion.g
            key={k}
            style={{ transformBox: 'fill-box', originY: 1 }}
            initial={reduce ? { opacity: 0 } : { y: -150, opacity: 0 }}
            animate={reduce ? { opacity: 1 } : { y: 0, opacity: 1, scaleY: [1, 1, 0.84, 1.04, 1] }}
            exit={{ opacity: 0, transition: { duration: 0.15 } }}
            transition={
              reduce
                ? { duration: 0.2 }
                : { y: { type: 'spring', stiffness: 420, damping: 16 }, opacity: { duration: 0.1 }, scaleY: { duration: 0.55, times: [0, 0.32, 0.45, 0.7, 1] } }
            }
          >
            <rect x={g.equipX + i * 24} y={invY} width={invW} height={invH} rx={3} fill="#E7EBF1" />
            <rect x={g.equipX + i * 24} y={invY + invH - 3} width={invW} height={3} rx={1} fill="#B8C2D1" />
            <rect x={g.equipX + i * 24 + 4} y={invY + 5} width={12} height={7} rx={1.2} fill="#0B1426" />
            <circle cx={g.equipX + i * 24 + 10} cy={invY + 17} r={1.8} fill={flowing ? '#5FD39A' : '#F5A524'} />
          </motion.g>
        ))}
      </AnimatePresence>
      {invUnits.length > 3 && (
        <text x={g.equipX + 70} y={invY - 3} textAnchor="end" fontSize="11" fontWeight="700" fill="#F5A524">
          ×{invUnits.length}
        </text>
      )}
      {hasInverter && (
        <text x={g.equipX + (invShown.length * 24 - 4) / 2} y={g.groundY + 13} textAnchor="middle" fontSize="11" fill="rgba(255,255,255,0.6)">
          {summary.inverterKw}kW
        </text>
      )}

      {/* 電池櫃 / battery rack */}
      {cellsShown > 0 && (
        <rect
          x={rackX - 2}
          y={g.groundY - cellsShown * (cellH + cellGap) - 3}
          width={rackW + 4}
          height={cellsShown * (cellH + cellGap) + 3}
          rx={3}
          fill="#C9D2DF"
        />
      )}
      <AnimatePresence>
        {Array.from({ length: cellsShown }).map((_, i) => {
          const y = g.groundY - (i + 1) * (cellH + cellGap);
          return (
            <motion.g
              key={i}
              initial={reduce ? { opacity: 0 } : { y: -140, opacity: 0 }}
              animate={reduce ? { opacity: 1 } : { y: 0, opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
              transition={reduce ? { duration: 0.2 } : { y: { type: 'spring', stiffness: 420, damping: 15 }, opacity: { duration: 0.1 } }}
            >
              <rect x={rackX} y={y} width={rackW} height={cellH} rx={1.5} fill="#13203A" />
              <rect
                x={rackX + 2}
                y={y + 1.6}
                width={rackW - 4}
                height={cellH - 3.2}
                rx={1}
                fill="#F5A524"
                className={flowing ? 'charge' : undefined}
                style={{ animationDelay: `${i * 0.12}s` }}
              />
            </motion.g>
          );
        })}
      </AnimatePresence>
      {batteryPacks > 10 && (
        <text x={rackX + rackW + 3} y={g.groundY - cellsShown * (cellH + cellGap) - 4} textAnchor="end" fontSize="11" fontWeight="700" fill="#F5A524">
          ×{batteryPacks}
        </text>
      )}
      {cellsShown > 0 && (
        <text x={rackX + rackW / 2} y={g.groundY + 13} textAnchor="middle" fontSize="11" fill="rgba(255,255,255,0.6)">
          {summary.batteryKwh}kWh
        </text>
      )}
    </svg>
  );
}
