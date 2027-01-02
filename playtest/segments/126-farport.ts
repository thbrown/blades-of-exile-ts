import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '125-away', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; await g.toTown(135); g.answer(/yes|wait/i); await g.go(25,5); await g.keys('N1'); g.clearAnswers(); if (g.townNum!==131) g.fail('no skiff '+g.townNum); await g.leave(); await g.toTown(127); g.say(g.status()); await g.talk('Martha','purchase'); await g.goSpot(1,/yes/i); if (g.townNum!==126) g.fail('no ferry'); await g.chores({id:'Nell',sell:['Mrrhrr'],food:['Provisioner','rations','Rations']}); await g.talk('Orselena','room').catch(()=>0); g.say(g.pack()+g.status());
} };
