import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '53-freed', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; await g.leave(); await g.camp(); await g.go(229,269); await g.go(230,269); await g.toTown(12); for (let i=0;i<4;i++) await g.talk('Bruskrud','miss');
await g.chores({id:'Yessenia',sell:['Gertrude','Carson']}); 
await g.hail('Yukiko'); await g.ask('train'); for (const pc of [0,1,2,4,5,3]) { const sum=()=>g.party.pcs.reduce((a,p)=>a+p.skills[Skill.MAGE_LORE]!,0); const need=15-sum(); if (need>0) g.train(pc,[[Skill.MAGE_LORE,g.party.pcs[pc]!.skills[Skill.MAGE_LORE]!+need]]); g.say(pc+' lore sum '+sum()); } g.trainAll(0); g.bye(); g.say(g.status());
} };
