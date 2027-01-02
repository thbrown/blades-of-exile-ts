import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '32-altar1', async run(g: PlayerAgent) {
g.quiet=true; g.noExit.add(101); await g.alert(); await g.go(9,9); await g.sit(0.97,40); await g.mana(5,52); if (g.who(/Hordling/)) g.fail('hordlings left');
} };
