import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '77-pit2', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.noExit.add(77); g.noExit.add(76); const up=async()=>{ g.answer(/climb|up|yes/i); await g.go(5,46); g.clearAnswers(); if (g.townNum!==76) g.fail('not up '+g.townNum); await g.cure(); await g.sit(0.97,60); g.answer(/climb/i); await g.go(18,43); g.clearAnswers(); if (g.townNum!==77) g.fail('not down again'); }; await up();
await g.sweep({rest:0.8,max:3,only:m=>m.curLoc.x<14,recover:up}); await up(); g.say(g.who()); g.say(g.status());
} };
