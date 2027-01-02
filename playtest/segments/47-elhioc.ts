import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '46-under', async run(g: PlayerAgent) {
const up=async()=>{ g.answer(/climb/i); await g.go(48,50,{fight:true}); g.clearAnswers(); if (g.townNum!==28) g.fail('not up: '+g.townNum); g.noExit.add(28); await g.sit(0.97,60); g.answer(/climb/i); await g.go(51,52); g.clearAnswers(); };
g.shun=/Drake/; g.number(1,1,1,1,1,2,2,2,2,3,3,3,4,4,6,6,0); g.quiet=true; await g.goSpot(14); g.quiet=false; g.say(g.fitness()+' '); g.shun=null as any; await g.sweep({rest:0.5,locked:true,only:(m)=>/Elhioc/.test(m.getName()),recover:up}); if (/Elhioc/.test(g.foes())) g.fail('Elhioc lives'); g.say(g.status()); 
} };
