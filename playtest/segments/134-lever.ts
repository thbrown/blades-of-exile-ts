import { PlayerAgent } from '../player';
import { WallSearch, type Lever } from '../../test/support/e3Walls';
import { threadPlan } from './133-walls';
const c = WallSearch.cellOf;
export default { from: '133-walls', async run(g: PlayerAgent) {
  g.quiet = true; g.strict = true; g.noExit.add(54); g.patience = 20000; g.leaveFrozen = true; const at = () => JSON.stringify(g.at); const l1 = g.spot(18), l2 = g.spot(19), down = g.spot(15);
  const A: Lever = { at: [l1.x, l1.y], opens: [[10, 18], [10, 19]] }, B: Lever = { at: [l2.x, l2.y], opens: [[7, 18], [7, 19]] };
  const foes = () => g.town.monsters.filter((m) => m.isAlive && !m.isFriendly && !/Black/.test(m.getName()) && !g.isFrozen(m));
  await threadPlan(g, (t) => t.party === c(17, 28)); g.say(`chamber ${at()} ${g.status()}${foes().length}`);
  for (let k = 0; k < 60 && foes().length; k++) { if (!await g.alert()) await g.turn(); } g.say(`awake ${foes().length} ${g.status()}${g.foes()}`); await g.heal(0.8); await g.cure();
  g.answer(/pull/i); await threadPlan(g, (s) => (s.levers & 1) === 1, { levers: [A] }); g.clearAnswers(); g.say(`lever 1 ${g.ter(10, 18)} ${at()} ${g.status()}`); if (g.ter(10, 18) === 108) g.fail('lever 1');
  g.say(`${at()} ${g.status()}${g.foes()}`);
} };
