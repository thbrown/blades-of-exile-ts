import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '72-noname', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; await g.leave(); await g.toTown(8); await g.chores({id:'Spragins',sell:['Grove'],train:'Starcap'}); await g.hail('Spragins'); await g.ask('spel'); await g.buy('Fire Barrier',3,1); await g.buy('Fire Barrier',4,1); await g.buy('Stealth',3,1); await g.buy('Stealth',4,1); g.bye(); await g.hail('Ginny'); await g.ask('food'); await g.buy('Iron Rations',0,4); g.bye(); g.say(g.status());
} };
