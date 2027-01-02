import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '85-out', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.forbid=(x,y)=>g.outdoors&&Math.abs(x-295)<=1&&Math.abs(y-271)<=1&&!(x===296&&y===271); await g.go(300,262,{near:4}); await g.camp(3); await g.heal(0.95); await g.camp(3); g.forbid=null; g.say(g.status()); await g.toTown(164); g.say(JSON.stringify(g.at)+g.status());
} };
