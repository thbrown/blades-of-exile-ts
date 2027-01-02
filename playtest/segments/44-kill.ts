import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '43-plate2', async run(g: PlayerAgent) {
g.quiet=true; await g.leave(); await g.toTown(151); g.quiet=false; await g.hail('Macitar'); await g.ask('spel','purc'); g.say(g.shopList()); await g.buy('Kill',3,1); await g.buy('Kill',4,1); await g.buy('Paralyze',3,1); g.bye(); 
} };
