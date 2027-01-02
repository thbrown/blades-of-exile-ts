import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '45-castle', async run(g: PlayerAgent) {
g.quiet=true; const up=async()=>{ g.answer(/climb/i); await g.go(48,50,{fight:true}); g.clearAnswers(); if (g.townNum!==28) g.fail('not up: '+g.townNum); g.noExit.add(28); await g.sit(0.97,60); g.answer(/climb/i); await g.go(51,52); g.clearAnswers(); };
await g.sweep({rest:0.85,skip:/Elhioc|Drake/,spots:false,recover:up}); await up(); g.say(g.who(/./)); g.say(g.status());
} };
