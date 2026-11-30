// B-DNA double helix, drawn to scale as a 2D projection.
// Pitch 3.4 nm per turn, diameter 2.0 nm, ~10.5 base pairs per turn.
// Strands are offset ~144° around the axis, which is what produces the
// alternating major and minor grooves.

export const HELIX = {
  width: 460,
  height: 600,
  cx: 230,
  top: 40,
  bottom: 520,
  turnPx: 200, // one helical turn = 3.4 nm
  bpPerTurn: 10.5,
  strandOffset: 0.8 * Math.PI, // 144°
} as const;

// Radius in px so that diameter : pitch = 2.0 : 3.4
export const RADIUS = (HELIX.turnPx * (2.0 / 3.4)) / 2;

export interface Rung {
  x1: number;
  x2: number;
  y: number;
  opacity: number;
}

export interface HelixFrame {
  front: [string, string];
  back: [string, string];
  rungs: Rung[];
}

const k = (2 * Math.PI) / HELIX.turnPx;
const fmt = (n: number) => n.toFixed(1);

function strand(phase: number, offset: number): { front: string; back: string } {
  let front = '';
  let back = '';
  let prevFront: boolean | null = null;
  for (let y = HELIX.top; y <= HELIX.bottom; y += 4) {
    const t = k * y + phase + offset;
    const x = HELIX.cx + RADIUS * Math.sin(t);
    const isFront = Math.cos(t) >= 0;
    const pt = `${fmt(x)} ${fmt(y)}`;
    if (isFront) {
      front += prevFront === true ? ` L${pt}` : ` M${pt}`;
    } else {
      back += prevFront === false ? ` L${pt}` : ` M${pt}`;
    }
    // Bridge the crossover so front/back segments meet without a gap.
    if (prevFront !== null && prevFront !== isFront) {
      if (isFront) back += ` L${pt}`;
      else front += ` L${pt}`;
    }
    prevFront = isFront;
  }
  return { front: front.trim(), back: back.trim() };
}

export function helixFrame(phase: number): HelixFrame {
  const a = strand(phase, 0);
  const b = strand(phase, HELIX.strandOffset);
  const step = HELIX.turnPx / HELIX.bpPerTurn;
  const rungs: Rung[] = [];
  for (let y = HELIX.top + step / 2; y < HELIX.bottom; y += step) {
    const t = k * y + phase;
    const x1 = HELIX.cx + RADIUS * Math.sin(t);
    const x2 = HELIX.cx + RADIUS * Math.sin(t + HELIX.strandOffset);
    const depth = (Math.cos(t) + Math.cos(t + HELIX.strandOffset)) / 2; // -1..1
    rungs.push({ x1, x2, y, opacity: 0.18 + 0.62 * ((depth + 1) / 2) });
  }
  return { front: [a.front, b.front], back: [a.back, b.back], rungs };
}
