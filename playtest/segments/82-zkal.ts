import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '81-lever', async run(g: PlayerAgent) {
g.quiet=true; g.patience=9000; g.wary=0.7; g.quaff=0.3; g.noExit.add(71);
for (const re of [/Weak Speed/,/Weak Curing/]) { const i=g.party.pcs[4]!.items.findIndex(x=>x.variety&&re.test(x.fullName)); if (i>=0) g.give(4,i,5); } { const i=g.party.pcs[4]!.items.findIndex(x=>/Steel Short/.test(x.fullName)); if (i>=0) g.give(4,i,5); }
const mv=(from:number,to:number,n:number)=>{ for (let k=0;k<n;k++) { const i=g.party.pcs[from]!.items.findIndex(x=>x.variety&&/Energy/.test(x.fullName)); if (i>=0) g.give(from,i,to); } }; mv(0,4,3); mv(0,3,1); mv(2,3,1);
await g.drink(3,/Energy/); await g.drink(4,/Energy/); await g.heal(0.9); g.say('potions '+g.party.pcs.map(p=>p.items.filter(i=>i.variety&&/Energy/.test(i.fullName)).length).join()+g.status());
await g.go(36,8,{fight:false,near:1}).catch(()=>0); await g.alert(); await g.sweep({only:m=>/Lich|Demon|Shambler/.test(m.getName())&&m.curLoc.y<12&&m.curLoc.x>28,rest:0.05}); g.say(g.status()+g.foes()); if (/Lich/.test(g.foes())) g.fail('Zkal lives'); if (g.party.pcs.some(p=>p.mainStatus!==1)) g.fail('dead: '+g.party.pcs.filter(p=>p.mainStatus!==1).map(p=>p.name));
} };
