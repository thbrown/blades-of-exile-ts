import { PlayerAgent } from '../player';
import { FieldType } from '../../src/data/fields';
import { WallSearch, type Lever, type WallState } from '../../test/support/e3Walls';
const DIRS: Record<string, string> = { '0,-1': 'N', '0,1': 'S', '1,0': 'E', '-1,0': 'W', '1,1': 'SE', '-1,-1': 'NW', '1,-1': 'NE', '-1,1': 'SW' };
/** Thread the moving walls to `goal`: follow one plan while the walls and the party keep to it, and plan again when they don't. */
export async function threadPlan(g: PlayerAgent, goal: (s: WallState) => boolean, o: { levers?: Lever[]; teleports?: Map<number, number>; turns?: number; limit?: number; pushable?: (x: number, y: number) => boolean; within?: (x: number, y: number) => boolean } = {}): Promise<void> {
  const town = g.townNum; const seen = { record: g.town.record, hasField: (x: number, y: number, f: FieldType): boolean => g.town.hasField(x, y, f) || f === FieldType.FIELD_QUICKFIRE && !!g.town.monsterAt({ x, y }) };
  const make = () => { const ws = new WallSearch({ town: seen, univ: g.univ, at: g.at } as never, o.levers, o.teleports); ws.pushable = o.pushable ?? (() => false);
    // `within` fences the search in: crates and walls together have too many states otherwise.
    if (o.within) { const w = ws as unknown as { next(s: WallState, dx: number, dy: number): WallState | null }; const all = w.next.bind(ws); w.next = (a, dx, dy) => { const n = all(a, dx, dy); if (!n) return null; const q = WallSearch.at(n); return o.within!(q.x, q.y) ? n : null; };
      // Only the shafts inside the fence tell two states apart.
      const ids = new WeakMap<number[], string>(); const near = (v: number[]) => { let k = ids.get(v); if (k === undefined) { k = v.filter((e) => { const l = e >> 2; const x = Math.floor(l / 48); return o.within!(x, 8); }).join(','); ids.set(v, k); } return k; };
      ws.key = (a) => `${a.party}|${a.levers}|${a.crates.join(',')}|${near(a.walls)}`; }
    return ws; };
  for (let n = 0; n < 160; n++) {
    let ws = make(); if (goal(ws.start)) return;
    const run = ws.search(ws.start, goal, o.turns ?? 200, o.limit ?? 400_000); if (!run) { await g.turn(); if (n > 90) g.fail(`no way through from ${JSON.stringify(g.at)}`); continue; }
    let st = ws.start; let ok = true;
    for (const [dx, dy] of run.moves) {
      const next = ws.after(st, dx, dy); if (!next) { ok = false; break; } st = next; const from = { ...g.at };
      if (!dx && !dy) await g.turn(); else { await g.step(DIRS[`${dx},${dy}`]!); if (g.townNum === town && g.at.x === from.x && g.at.y === from.y) await g.step(DIRS[`${dx},${dy}`]!); }
      if (g.townNum !== town) return; if (g.inFight) await g.fight(); const hurt = Math.min(...g.party.pcs.map((q) => q.curHealth / q.maxHealth)); if (hurt < 0.35) await g.heal(0.6);
      const p = WallSearch.at(st); ws = make(); if (goal(st) && g.at.x === p.x && g.at.y === p.y) return;
      if (g.at.x !== p.x || g.at.y !== p.y || ws.start.walls.join() !== st.walls.join()) { ok = false; break; }
    }
    if (ok) return;
  }
  g.fail(`still not through at ${JSON.stringify(g.at)}`);
}
const c = WallSearch.cellOf;
export default { from: '132-barrels', async run(g: PlayerAgent) {
  g.quiet = true; g.strict = true; g.noExit.add(54); g.patience = 20000; const at = () => JSON.stringify(g.at);
  await g.go(26, 42); await g.go(24, 42); g.say(`door ${at()}`);
  const portal = g.spot(11), l1 = g.spot(18), l2 = g.spot(19), down = g.spot(15);
  g.answer(/yes|enter|step/i); await threadPlan(g, (s) => s.party === c(40, 6), { teleports: new Map([[c(portal.x, portal.y), c(40, 6)]]) }); g.clearAnswers(); g.say(`north ${at()} ${g.status()}`);
} };
