import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '98-brew', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.noExit.add(78); g.noExit.add(79); for (let k=0;k<6&&g.fitness()<0.9;k++) { await g.sit(0.95,40); await g.heal(0.8); await g.cure(); } g.say(g.status()+g.foes()); if (g.fitness()<0.75) g.fail('unrested '+g.fitness());
} };
