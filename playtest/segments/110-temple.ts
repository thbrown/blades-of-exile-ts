import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '109-athame', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.noExit.add(25); g.patience=9000; for (let k=0;k<6&&g.fitness()<0.93;k++) { await g.sit(0.95,40); await g.heal(0.8); await g.cure(); } g.say(g.status()+g.foes()); if (g.fitness()<0.88) g.fail('unrested '+g.fitness());
} };
