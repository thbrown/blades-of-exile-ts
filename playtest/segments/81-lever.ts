import { PlayerAgent } from '../player';
import { WallSearch } from '../../test/support/e3Walls';
import { fire, thread } from './80-walls';
export default { from: '80-walls', async run(g: PlayerAgent) {
  const where = () => g.at as { x: number; y: number };
  g.quiet = true; g.strict = true; g.leaveFrozen = true; g.patience = 9000; g.wary = 0.35; g.quaff = 0.3; g.noExit.add(71);
  await g.sit(0.95, 8); g.say(g.status());
  await g.sneak(42, 12, { near2: 1 }); g.say(`north door ${g.status()}`); await g.keys('N2'); if (where().y !== 10) await g.keys('N1'); if (where().y !== 10) g.fail(`lever room: ${JSON.stringify(where())}`);
  await g.keys('N4'); if (where().y !== 6) g.fail(`lever room: ${JSON.stringify(where())}`);
  await fire(g, 42, 5); await fire(g, 42, 7);
  const lever = { at: [46, 1] as [number, number], opens: [[39, 9], [38, 10]] as [number, number][] };
  g.answer(/pull|yes/i);
  await thread(g, (s) => (s.levers & 1) === 1, [lever], 100); g.clearAnswers(); g.say(`lever: portcullis ${g.ter(39, 9)} ${g.status()}`);
  if (g.ter(39, 9) !== 109) g.fail(`not open: ${JSON.stringify(where())}`);
  await thread(g, (s) => WallSearch.at(s).x <= 38 && WallSearch.at(s).y <= 9, [], 100); g.say(`into the throne room ${JSON.stringify(where())}${g.status()}`);
  g.say(`potions ${g.party.pcs.map((p) => p.items.filter((i) => i.variety && /Energy/.test(i.fullName)).length).join()}`);
} };
