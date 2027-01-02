import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '77-zkal', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.leaveFrozen=true; g.wary=0.35; g.patience=5000; const tp=[14,15,16,17,18,19,20,21,22,23].map(i=>g.spot(i,70)); g.forbid=(x,y)=>g.townNum===70&&tp.some(p=>p.x===x&&p.y===y); const o={avoid:/Wight|Spirit|Spectre|Quick|Vampire/,near2:1};
await g.sneak(42,1,o); await g.go(40,1); g.say('lever '+g.ter(35,1)+g.status()); await g.sneak(36,3,o); await g.sneak(25,7,o); await g.go(25,5); await g.sneak(3,1,o); await g.go(3,3); await g.sneak(9,9,o); g.forbid=null; g.answer(/yes|enter|step/i); await g.keys('S1'); g.clearAnswers(); g.say('portal '+JSON.stringify(g.at)+g.status()); if (g.at.y!==45) g.fail('no portal');
const pot=g.party.pcs.reduce((a,p)=>a+p.items.filter(i=>i.variety&&/Energy/.test(i.fullName)).length,0); g.say('potions '+pot+' '+g.status()); if (pot<9) g.fail('potions '+pot);
} };
