import { PlayerAgent } from '../player';
import { traps } from './116-lair';
export default { from: '117-efreets', async run(g: PlayerAgent) {
  g.quiet = true; g.strict = true; g.leaveFrozen = true; g.wary = 0.35; g.patience = 9000; g.noExit.add(74); g.noExit.add(75); g.forbid = traps(g, false); const at = () => g.at as { x: number; y: number };
  await g.sneak(33, 27, { near2: 1 }); await g.dispel(33, 28); await g.sneak(37, 30, { near2: 1 }); g.answer(/pull/i); await g.keys('N1'); g.clearAnswers(); g.say(`lever ${g.ter(30, 31)} ${g.status()}${g.foes()}`); if (g.ter(30, 31) !== 150) g.fail('not pulled');
  await g.sneak(22, 31, { near2: 1 }); await g.keys('NW1'); if (at().x !== 21 || at().y !== 30) g.fail(`the floor: ${JSON.stringify(at())}`); await g.keys('NW1 E3 W1 E1 W1 E2 W1'); g.say(`floor ${JSON.stringify(at())} ${[26, 27, 28].map((y) => Array.from({ length: 7 }, (_, i) => (g.ter(19 + i, y) === 150 ? '.' : '#')).join('')).join(' ')}`);
  await g.keys('N1 NW1 NE1 N1'); g.say(JSON.stringify(at())); if (at().y !== 25) g.fail('not through'); await g.keys('NW1'); if (at().y !== 24) await g.keys('NW1'); g.say(`ledge ${JSON.stringify(at())}${g.status()}`); if (at().y > 24) g.fail('no secret door');
} };
