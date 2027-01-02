import { PlayerAgent } from '../player';
import { WallSearch, type Lever } from '../../test/support/e3Walls';
import { threadPlan } from './133-walls';
const c = WallSearch.cellOf;
export default { from: '135-reap', async run(g: PlayerAgent) {
  g.quiet = true; g.strict = true; g.noExit.add(54); g.patience = 20000; const at = () => JSON.stringify(g.at); const l1 = g.spot(18), l2 = g.spot(19), down = g.spot(15);
  const B: Lever = { at: [l2.x, l2.y], opens: [[7, 18], [7, 19]] };
  await threadPlan(g, (s) => { const p = WallSearch.at(s); return p.x === 18 && p.y === 8; }); g.say(`crate room ${at()}`);
  g.answer(/pull/i); await threadPlan(g, (s) => (s.levers & 1) === 1, { levers: [B], limit: 2_000_000, within: (x, y) => x >= 17 && (x <= 18 && y <= 10 || y === 4), pushable: (x, y) => x === 18 && y <= 10 }); g.clearAnswers(); g.say(`lever 2 ${g.ter(7, 18)} ${at()}`); if (g.ter(7, 18) === 108) g.fail('lever 2');
  await g.alert(); await g.alert(); await g.heal(0.8); for (let k = 0; k < 6 && g.fitness() < 0.97; k++) { await g.sit(0.99, 40); await g.heal(0.9); await g.cure(); } g.say(`rested ${g.status()}`);
  g.answer(/climb|yes|down/i); await threadPlan(g, (s) => s.party === c(down.x, down.y), { limit: 1_000_000 }); g.clearAnswers(); g.say(`${g.townNum} ${at()} ${g.status()}${g.foes()}`); if (g.townNum !== 103) g.fail('not down');
} };
