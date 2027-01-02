import { PlayerAgent } from '../player';
/** The Efreets' squares (spot 1), the lizards' (157) and the trap that shuts at (23,11). */
export const traps = (g: PlayerAgent, all = true) => (x: number, y: number): boolean => g.townNum === 74 && (x === 23 && y === 11 || y === 28 && (x === 31 || x === 35) || all && x === 22 && (y === 13 || y === 15 || y === 17));
export default { from: '115-kneece', async run(g: PlayerAgent) {
  g.quiet = true; g.strict = true; g.leaveFrozen = true; g.patience = 9000; await g.leave(); await g.go(122, 312); await g.keys('E1'); if (g.townNum !== 74) g.fail('no lair'); g.noExit.add(74); g.noExit.add(75);
  g.forbid = traps(g); await g.go(10, 43); await g.go(10, 41); await g.sneak(21, 17, { near2: 1 }); g.forbid = traps(g, false); await g.keys('E1'); await g.alert(); await g.alert();
  g.say(`${JSON.stringify(g.at)} ${g.status()}${g.foes()}`); await g.heal(0.8); await g.cure(); g.say(g.status()); if (Math.min(...g.party.pcs.map((p) => p.curHealth / p.maxHealth)) < 0.3) g.fail('hurt');
} };
