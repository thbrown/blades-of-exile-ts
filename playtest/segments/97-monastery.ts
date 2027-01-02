import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '96-isles', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; await g.camp(2); g.say(g.status()); await g.go(331,463).catch(()=>0); if (g.townNum!==78) await g.toTown(78); g.say(g.status()+g.foes()); g.noExit.add(78); g.noExit.add(79); g.leaveFrozen=true; g.wary=0.35; g.patience=9000;
const s2=g.spot(2); g.say('alarm '+JSON.stringify(s2)+' avoid '+g.townPath({x:37,y:6},{})?.length); await g.sneak(37,6,{near2:1}); g.answer(/climb|yes|up/i); await g.keys('N1'); g.clearAnswers(); if (g.townNum!==79) g.fail('not up '+JSON.stringify(g.at)); g.say(g.status()+g.foes());
} };
