import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '99-library', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.noExit.add(78); g.noExit.add(79); g.leaveFrozen=true; g.wary=0.35; g.patience=9000; await g.sneak(29,5,{near2:1}); g.answer(/climb|yes|down/i); await g.go(29,4).catch(()=>0); g.clearAnswers(); if (g.townNum!==78) g.fail('not down '+JSON.stringify(g.at)); g.say(g.status()+g.foes()); 
} };
