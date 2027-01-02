import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '16-train', async run(g: PlayerAgent) {
g.quiet=true; await g.leave('n'); g.forbid=(x,y)=>g.outdoors&&x===155&&y===418; await g.toTown(82); await g.sweep(); await g.search(8); if (g.townNum!==82) await g.toTown(82); await g.goSpot(12,/pull/i); await g.leave('w'); g.forbid=null; g.answer(/yes|take|open|get/i,/yes|take|open|get/i); await g.go(161,413); g.clearAnswers(); if (g.party.gold<1900) g.fail('no hoard '+g.party.gold);
await g.toTown(138); await g.chores({id:'Ivanova',sell:['Ivanova','Weaponsmith'],train:'Londo',food:['Provisioner','rations','Crude']});
} };
