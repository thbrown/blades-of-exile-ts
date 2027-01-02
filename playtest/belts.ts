/**
 * Riding conveyor belts (Exile III's Tower of Shifting Floors): plan over
 * "step, then the belt under you shoves you on", take one move, look again.
 * Planning afresh each turn is what survives a fight on a moving floor.
 */
import { TerSpec } from '../src/data/terrain';
import { FieldType } from '../src/data/fields';
import { Spell } from '../src/data/spell';
import { GameMode } from '../src/game/modes';
import type { PlayerAgent } from './player';
const D: [string, number, number][] = [['N', 0, -1], ['NE', 1, -1], ['E', 1, 0], ['SE', 1, 1], ['S', 0, 1], ['SW', -1, 1], ['W', -1, 0], ['NW', -1, -1]];
export interface BeltOpts { limit?: number; shut?: (x: number, y: number) => boolean; lava?: boolean; tries?: number; /** Under Stealth, without stopping to fight while this holds. */ run?: (x: number, y: number) => boolean; heal?: number; /** On the run, fight what bars the way if there are no more than this many about. */ pick?: number }
type Move = { key: string; x: number; y: number };
export function beltPlan(g: PlayerAgent, goal: (x: number, y: number) => boolean, o: BeltOpts = {}): Move[] | null {
  const a = g as any; const town = g.town; const rec = town.record; const n = rec.maxDim; const secret = a.session.secretDoorTerrains() as Set<number>;
  const ty = (x: number, y: number) => a.univ.terrainType(rec.terrain[x]![y]!);
  const door = (x: number, y: number) => { const t = ty(x, y); return t.special === TerSpec.CHANGE_WHEN_STEP_ON || t.special === TerSpec.UNLOCKABLE || secret.has(rec.terrain[x]![y]!); };
  const ways = new Set(rec.specialLocs.filter((l) => l.spec >= 0 && a.wayThrough(rec, l.spec)).map((l) => l.y * n + l.x));
  const open = (x: number, y: number) => ways.has(y * n + x) || x >= 0 && y >= 0 && x < n && y < n && !o.shut?.(x, y) && (door(x, y) || !a.session.townIsBlocked({ x, y }))
    && (o.lava || ty(x, y).special !== TerSpec.DAMAGING) && !town.hasField(x, y, FieldType.BARRIER_FORCE) && !town.hasField(x, y, FieldType.BARRIER_FIRE);
  const foes = new Set(town.monsters.filter((m) => m.isAlive && !m.isFriendly && (m as any).active === 2).map((m) => m.curLoc.y * n + m.curLoc.x));
  const asleep = new Set(town.monsters.filter((m) => m.isAlive && !m.isFriendly && (m as any).active !== 2).map((m) => m.curLoc.y * n + m.curLoc.x));
  const run = (x: number, y: number): [number, number] => {
    const t = ty(x, y); if (t.special !== TerSpec.CONVEYOR) return [0, 0];
    const d = D[t.flag1 as number]; return d ? [d[1], d[2]] : [0, 0];
  };
  const s0 = g.at; const k0 = s0.y * n + s0.x; const cost = new Map([[k0, 0]]); const back = new Map<number, [number, string]>(); const buckets: number[][] = [[k0]];
  for (let c = 0; c < buckets.length && c < (o.limit ?? 3000); c++) for (const k of buckets[c] ?? []) {
    if (cost.get(k) !== c) continue; const x = k % n; const y = (k - x) / n;
    if (goal(x, y)) { const out: Move[] = []; for (let q = k; q !== k0;) { const [p, key] = back.get(q)!; out.unshift({ key, x: q % n, y: Math.floor(q / n) }); q = p; } return out; }
    const [bx, by] = run(x, y);
    for (const [key, dx, dy] of [...D, ['.', 0, 0] as [string, number, number]]) {
      if (bx && dx === -bx || by && dy === -by) continue;
      const mx = x + dx; const my = y + dy; if (key !== '.' && !open(mx, my)) continue;
      const [rx, ry] = run(mx, my); const go = (rx || ry) && open(mx + rx, my + ry) && !door(mx + rx, my + ry); const nx = go ? mx + rx : mx; const ny = go ? my + ry : my;
      const k2 = ny * n + nx; const w = c + 1 + (door(mx, my) ? 2 : 0) + (foes.has(my * n + mx) ? 12 : asleep.has(my * n + mx) ? 30 : 0) + (ty(mx, my).special === TerSpec.DAMAGING ? 15 : 0);
      if (w < (cost.get(k2) ?? Infinity)) { cost.set(k2, w); back.set(k2, [k, key]); (buckets[w] ??= []).push(k2); }
    }
    buckets.length = Math.max(buckets.length, c + 1);
  }
  return null;
}
/** Ride to where `goal` holds (or out of this town); fights as they come. */
export async function beltTo(g: PlayerAgent, goal: (x: number, y: number) => boolean, o: BeltOpts = {}): Promise<void> {
  const t0 = g.townNum; let still = 0;
  for (let i = 0; i < (o.tries ?? 600); i++) {
    const a = g as any; const run = o.run?.(g.at.x, g.at.y) ?? false; if (run && g.session.mode === GameMode.COMBAT) { a.hand.endCombat(); await a.settle(); }
    if (run) { const low = g.party.pcs.some((p) => p.mainStatus === 1 && p.curHealth < p.maxHealth * (o.heal ?? 0.35)); if (low && g.party.pcs[5]!.curSp >= 8) await g.heal(0.6, 1); else if ((g.party.partyStatus[0] ?? 0) < 2) { const c = [4, 3].find((v) => g.party.pcs[v]!.mainStatus === 1 && g.party.pcs[v]!.curSp >= 5); if (c !== undefined) await g.cast(c, Spell.STEALTH); } }
    else await g.alert(); if (g.outdoors || g.townNum !== t0) return; const at = g.at; if (goal(at.x, at.y)) return;
    const p = beltPlan(g, goal, o); if (!p?.length) g.fail(`no belt route from ${at.x},${at.y} in ${t0}`);
    const m = p[0]!; if (m.key === '.') { await a.hand.pause(); await a.settle(); } else if (run) { await a.hand.move(D.findIndex((d) => d[0] === m.key)); await a.settle(); } else await g.keys(`${m.key}1`);
    if (!g.outdoors && g.townNum === t0 && g.at.x === at.x && g.at.y === at.y) { if (run && ++still % 4 === 0 && g.hostiles(2).length && g.hostiles(8).length <= (o.pick ?? 4)) { const b = g.bail; g.bail = null; await g.fight(); g.bail = b; } if (!run) still++; if (still > 25) g.fail(`stuck on the belts at ${at.x},${at.y} going ${m.key}: ${g.full.slice(-9).map((l) => l.trim()).join("|")} near ${g.town.monsters.filter((v) => v.isAlive && Math.max(Math.abs(v.curLoc.x - at.x), Math.abs(v.curLoc.y - at.y)) < 3).map((v) => v.getName() + (v.curLoc.x - at.x) + "," + (v.curLoc.y - at.y)).join(" ")} mode ${g.session.mode}`); } else still = 0;
  }
  g.fail(`still riding at ${g.at.x},${g.at.y}`);
}
