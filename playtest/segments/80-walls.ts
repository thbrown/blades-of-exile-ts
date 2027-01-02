import { PlayerAgent, Spell } from '../player';
import { FieldType } from '../../src/data/fields';
import { WALL_FLOOR, WALL_NORTH, WALL_SOUTH } from '../../src/game/e3MovingWalls';
import { WallSearch, type WallState } from '../../test/support/e3Walls';

const DIRS: Record<string, string> = { '0,-1': 'N', '0,1': 'S', '1,0': 'E', '-1,0': 'W', '1,1': 'SE', '-1,-1': 'NW', '1,-1': 'NE', '-1,1': 'SW' };
/** Walk to where `goal` holds among the moving walls, planning afresh from what the walls really do. */
export async function thread(g: PlayerAgent, goal: (s: WallState) => boolean, levers: ConstructorParameters<typeof WallSearch>[1] = [], turns = 90): Promise<void> {
  for (let n = 0; n < 200; n++) {
    const ws = new WallSearch({ town: g.town, univ: g.univ, at: g.at } as never, levers, new Map(), { throughFire: true });
    if (goal(ws.start)) return;
    const run = ws.search(ws.start, goal, turns); if (!run) g.fail(`no way past the walls from ${JSON.stringify(g.at)}`);
    const [dx, dy] = run.moves[0]!; const from = { ...g.at };
    if (!dx && !dy) await g.turn(); else { await g.keys(DIRS[`${dx},${dy}`]!); if (g.at.x === from.x && g.at.y === from.y) await g.keys(DIRS[`${dx},${dy}`]!); }
    if (run.moves.length === 1) return;
  }
}
export async function fire(g: PlayerAgent, x: number, y: number): Promise<void> {
  if (g.party.pcs[3]!.curSp < 9) await g.drink(3, /Energy/);
  await g.cast(3, Spell.BARRIER_FIRE, { x, y });
  if (!g.town.hasField(x, y, FieldType.BARRIER_FIRE)) g.fail(`no barrier at (${x},${y}): ${g.full.slice(-3).join(' / ')}`);
}
const C = WallSearch.cellOf;
export default { from: '79-zkal2', async run(g: PlayerAgent) {
  g.quiet = true; g.strict = true; g.leaveFrozen = true; g.patience = 8000; g.wary = 0.35; g.noExit.add(71);
  await g.sneak(12, 30, { near2: 1 }); g.answer(/yes/i); await g.keys('S1'); g.clearAnswers(); if (g.at.x !== 42) g.fail('no portal');
  const pad = { E: [46, 40], S: [44, 46] } as const;
  for (const p of ['E', 'E', 'S', 'E'] as const) { const [x, y] = pad[p]; await g.go(p === 'E' ? 45 : x, p === 'S' ? 45 : y); g.answer(/yes/i); await g.keys(`${p}1`); g.clearAnswers(); }
  if (g.at.x !== 34 || g.at.y !== 45) g.fail(`the pads: ${JSON.stringify(g.at)}`);
  g.say(`past the pads ${g.status()}`);
  const P = (x: number, y: number) => g.ter(x, y);
  await g.go(32, 42); await g.keys('N1'); if (g.at.y === 42) await g.keys('N1'); g.say(`doorway ${JSON.stringify(g.at)}`);
  for (let k = 0; k < 40 && P(32, 40) !== WALL_FLOOR; k++) await g.turn();
  await fire(g, 32, 40);
  await thread(g, (s) => s.party === C(31, 36)); if (g.at.x !== 31) await g.keys('W1');
  g.say(`past the first walls ${JSON.stringify(g.at)}`); if (g.at.x !== 31) g.fail('not at the door');
  await g.keys('W1'); if (g.at.x !== 30) g.fail('not in the passage');
  await fire(g, 30, 35); await g.keys('N1');
  for (let k = 0; k < 60 && P(30, 27) !== WALL_NORTH; k++) { if (g.at.y > 29 && P(30, g.at.y - 1) === WALL_FLOOR && P(30, g.at.y - 2) !== WALL_SOUTH) await g.keys('N1'); else await g.turn(); }
  g.say(`passage ${JSON.stringify(g.at)}`); await fire(g, 30, 28); await g.keys('NE1'); if (g.at.x !== 31) await g.keys('NE1');
  if (g.at.x !== 31 || g.at.y !== 28) g.fail(`the door: ${JSON.stringify(g.at)}`); g.say(g.status());
} };
