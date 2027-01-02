import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '58-fort', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; await g.leave('n'); await g.toTown(151); g.quiet=false; await g.hail('Macitar'); await g.ask('spel','purc'); await g.buy('Paralyze',4,1); g.bye(); 
} };
