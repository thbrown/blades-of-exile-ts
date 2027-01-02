/** Push barrels into pits: a search over where the party and one barrel stand, by `push_loc`'s rules. */
import { FieldType } from '../src/data/fields';
import type { PlayerAgent } from './player';
type P = { x: number; y: number };
const D: [string, number, number][] = [['N', 0, -1], ['S', 0, 1], ['E', 1, 0], ['W', -1, 0], ['NE', 1, -1], ['NW', -1, -1], ['SE', 1, 1], ['SW', -1, 1]];
const PIT = 86, WATER = 71, c = (x: number, y: number) => x * 64 + y;
const barrelsOf = (g: PlayerAgent): P[] => { const o: P[] = []; for (let x = 0; x < 48; x++) for (let y = 0; y < 48; y++) if (g.town.hasField(x, y, FieldType.OBJECT_BARREL)) o.push({ x, y }); return o; };
export { barrelsOf };
/** The moves that sink the barrel at `b`, or null. */
export function plan(g: PlayerAgent, b: P, avoid: (x: number, y: number) => boolean = () => false): string[] | null {
  const thing = (x: number, y: number) => g.town.hasField(x, y, FieldType.OBJECT_BARREL) && !(x === b.x && y === b.y) || g.town.hasField(x, y, FieldType.OBJECT_CRATE) || g.town.hasField(x, y, FieldType.OBJECT_BLOCK);
  const door = (x: number, y: number) => [101, 102, 103, 104].includes(g.ter(x, y));
  const spots = new Set((g.town.record.specialLocs as P[]).map((s) => c(s.x, s.y)));
  const open = new Uint8Array(4096), walk = new Uint8Array(4096), sink = new Uint8Array(4096);
  for (let x = 1; x < 47; x++) for (let y = 1; y < 47; y++) {
    const t = g.ter(x, y); const free = g.terrainFree(x, y); sink[c(x, y)] = Number(t === PIT || t === WATER);
    open[c(x, y)] = Number(free && g.seesThrough(x, y) && !thing(x, y) && t !== PIT); walk[c(x, y)] = Number((free || door(x, y)) && !thing(x, y) && t !== PIT && !spots.has(c(x, y)) && !avoid(x, y));
  }
  const s0 = c(g.at.x, g.at.y) * 4096 + c(b.x, b.y); const back = new Map<number, [number, number]>([[s0, [-1, -1]]]); let q = [s0];
  while (q.length && back.size < 3_000_000) {
    const n: number[] = [];
    for (const s of q) {
      const pc = Math.floor(s / 4096), bc = s % 4096;
      for (let i = 0; i < D.length; i++) {
        const d = D[i]![1] * 64 + D[i]![2]; const to = pc + d; let nb = bc;
        if (to === bc) { const far = bc + d; if (sink[far]) { const out = [D[i]![0]]; for (let k = s; back.get(k)![0] >= 0; k = back.get(k)![0]) out.unshift(D[back.get(k)![1]]![0]); return out; } nb = open[far] ? far : pc; } else if (!walk[to]) continue;
        const ns = to * 4096 + nb; if (!back.has(ns)) { back.set(ns, [s, i]); n.push(ns); }
      }
    }
    q = n;
  }
  return null;
}
