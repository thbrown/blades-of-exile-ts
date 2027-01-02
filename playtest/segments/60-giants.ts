import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '59-dellston', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; await g.leave(); await g.go(230,269); await g.go(229,269); await g.camp(); await g.toTown(30); g.say(g.foes()); await g.sweep({rest:0.7,skip:/Eyebeast/}); g.say(g.foes()+' | '+g.stats.fights+' fights'); g.say(g.status()); 
} };
