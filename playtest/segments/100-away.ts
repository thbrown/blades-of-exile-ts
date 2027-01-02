import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '99-library', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.noExit.add(78); g.noExit.add(79); g.leaveFrozen=true; g.wary=0.35; g.patience=9000; await g.sneak(18,5,{near2:1}); g.answer(/climb|yes|down/i); await g.go(18,4).catch(()=>0); g.clearAnswers(); if (g.townNum!==78) g.fail('not down '+JSON.stringify(g.at)); g.say(g.status()+g.foes()); await g.sneak(24,42,{near2:1}); g.noExit.delete(78); await g.leave(); g.say(g.status()); 
await g.go(325,464).catch(()=>0); g.say(JSON.stringify(g.at));
} };
