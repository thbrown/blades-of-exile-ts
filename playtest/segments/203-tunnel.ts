import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '202-lorelei', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; const at=()=>g.townNum+JSON.stringify(g.at); await g.leave(); for (let i=0;i<5;i++) g.answer(/^yes|attack/i); await g.mount(40); await g.toTown(61); g.clearAnswers(); if (g.fitness()<0.95) { await g.leave(); await g.camp(); await g.toTown(61); } g.say(at()+g.foes()); await g.goSpot(2).catch((e:any)=>g.say('2 '+e)); g.say(g.map(0,0,40,40).split('\n').filter(l=>/[.@>]/.test(l)).join('\n')); g.say('S '+[1,2,9,11,15].map(i=>i+':'+JSON.stringify(g.spot(i))).join(' ')+at());
} };
