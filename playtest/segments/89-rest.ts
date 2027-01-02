import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '88-pit', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.noExit.add(77); g.noExit.add(76); await g.brim(0.3,2); for (let k=0;k<6&&g.fitness()<0.93;k++) { await g.sit(0.95,25); await g.heal(0.8); await g.cure(); g.say(g.status()); } g.say(g.foes()); if (g.fitness()<0.85) g.fail('not rested '+g.fitness());
} };
