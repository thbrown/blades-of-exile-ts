import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '83-ring', async run(g: PlayerAgent) {
g.quiet=true; g.rich=true; g.quaff=0.15; g.strict=true; g.patience=9000; g.wary=0.35; g.leaveFrozen=true; g.noExit.add(71); g.noExit.add(70);
for (const re of [/Gold Weight Ring/,/Brew of Ironskin/]) { const h=g.hasItem(re); if (h) await g.drop(re); }
{ const h=g.hasItem(/Ring of Magery/)!; g.give(h[0],h[1],3); } await g.brim(0.9); await g.heal(0.9); await g.cure(); await g.brim(0.8); g.say(g.status());
g.say('down '+JSON.stringify(g.townPath({x:32,y:31},{near:1})?.length)); await g.sneak(32,31,{near2:1}); g.answer(/yes/i); await g.keys('S1'); g.clearAnswers(); g.say(JSON.stringify(g.at)); if (g.at.x!==12) g.fail('no portal home'); await g.sneak(13,2,{near2:1}); g.answer(/climb|yes|up/i); await g.keys('N1'); g.clearAnswers(); if (g.townNum!==70) g.fail('no stairs'); g.say(g.status()); 
g.say("ring "+JSON.stringify(g.party.pcs.map(p=>p.items.filter(i=>/Ring of Mag/.test(i.fullName)).map(i=>i.charges).join())));
} };
