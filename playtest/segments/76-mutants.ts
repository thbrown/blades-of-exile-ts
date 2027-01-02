import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '75-pit', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; const n0=()=>g.town.monsters.filter(m=>m.isAlive&&/Mutant/.test(m.getName())).length; 
await g.sweep({rest:0.8,skip:/Slime/,only:(m)=>m.curLoc.x<36,max:60,until:()=>n0()<4}); g.say('giants left '+n0()+' '+g.status());
} };
