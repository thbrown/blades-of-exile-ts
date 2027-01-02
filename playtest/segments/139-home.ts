import { PlayerAgent } from '../player';
import { WallSearch } from '../../test/support/e3Walls';
import { threadPlan } from './133-walls';
const c = WallSearch.cellOf;
export default { from: '138-war', async run(g: PlayerAgent) {
  g.quiet = true; g.strict = true; g.noExit.add(54); g.patience = 20000; await g.heal(0.9); await g.go(6, 18); g.say(`gate ${g.ter(7, 18)}`);
  for (const x of [11, 15, 22, 32]) { await threadPlan(g, (t) => WallSearch.at(t).x >= x, { limit: 1_500_000 }); g.say(`at ${JSON.stringify(g.at)}`); }
  g.answer(/yes|enter/i); await threadPlan(g, (s) => s.party === c(5, 43), { teleports: new Map([[c(40, 5), c(5, 43)]]) }); g.clearAnswers(); g.say(`portal ${JSON.stringify(g.at)}`);
  await threadPlan(g, (t) => t.party === c(24, 42), { limit: 1_500_000 }); g.noExit.delete(54); await g.go(26, 42).catch(() => 0); await g.leave(); await g.mount(40); await g.toTown(8); await g.talk('Mayor Knight', 'miss').catch(() => 0); await g.talk('Quinn', 'room').catch(() => 0);
  await g.chores({ sell: ['Grove'], train: 'Starcap', food: ['Ginny', 'food', 'Iron Rations'] }); g.say(g.pack()); g.say(g.party.pcs.map((p) => `${p.level}:${p.skillPts}`).join());
} };
