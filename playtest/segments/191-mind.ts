import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '190-level3', async run(g: PlayerAgent) {
const { beltTo } = await import('../belts'); g.quiet=true; g.strict=false; const at=()=>JSON.stringify(g.at); g.first=/Crystal/; const C=()=>g.town.monsters.find(m=>m.isAlive&&/Crystal/.test(m.getName())); const c0=C()!.curLoc; for (let i=0;i<4;i++) g.answer(/^ok|yes|enter|step/i);
await beltTo(g,(x,y)=>Math.max(Math.abs(x-c0.x),Math.abs(y-c0.y))<=2,{run:()=>true,pick:3,heal:0.5,lava:false}); if (g.townNum!==60) g.fail('town '+g.townNum); g.say('at the crystal '+at()+' hp '+g.party.pcs.map(p=>p.curHealth).join()+' crystal '+C()?.health); g.clearAnswers(); for (let i=0;i<4;i++) g.answer(/^ok/i); const H0=g.party.pcs.map(p=>p.mainStatus).join('');
for (let k=0;k<20&&C();k++) { if (g.hostiles(9).length) await g.fight(); else await beltTo(g,(x,y)=>Math.max(Math.abs(x-c0.x),Math.abs(y-c0.y))<=1,{run:()=>true}); }
g.say('crystal '+(C()?.health??'GONE')+' golems '+g.town.monsters.filter(m=>m.isAlive).length+at()+g.status()+H0); if (C()) g.fail('crystal stands '+C()!.health); if (g.party.pcs.some(p=>p.mainStatus!==1)) g.fail('dead');
} };
