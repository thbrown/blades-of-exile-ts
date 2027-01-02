import { PlayerAgent } from '../player';
import { traps } from './116-lair';
export default { from: '116-lair', async run(g: PlayerAgent) {
  g.quiet = true; g.strict = true; g.leaveFrozen = false; g.thrift = 99; g.patience = 20000; g.noExit.add(74); g.noExit.add(75); g.forbid = traps(g, false);
  await g.sweep({ only: (m) => /Efreet/.test(m.getName()), rest: 0 }); g.say(`${g.status()}${g.foes()}`); if (/Efreet/.test(g.foes())) g.fail('Efreets left');
  g.thrift = 0; for (let k = 0; k < 6 && g.fitness() < 0.93; k++) { await g.sit(0.95, 40); await g.heal(0.8); await g.cure(); } g.say(`${g.status()}${g.foes()}`); if (g.fitness() < 0.85) g.fail('unrested');
} };
