import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '62-runes', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.shun=/Dark Wyrm/; const a=g.path(g.spot(16))?.length??999; await g.goSpot(a<60?16:15,/climb/i); g.clearAnswers(); if (g.townNum!==30) g.fail('not up'); g.say('up '+g.status()); await g.leave(); g.say(g.status()); await g.go(229,269); await g.go(230,269); await g.toTown(8); g.shun=null; await g.hail('Ginny'); await g.ask('food'); await g.buy('Iron Rations',0,12); g.bye(); await g.chores({id:'Spragins',sell:['Grove'],train:'Starcap'}); await g.drop(/^Cursed|Piece of Paper/); g.noExit.add(g.townNum); await g.sit(0.97,40); g.say(g.status());
} };
