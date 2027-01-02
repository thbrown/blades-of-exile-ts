import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '177-hall', async run(g: PlayerAgent) {
const { beltTo } = await import('../belts'); g.quiet=true; g.strict=false; const at=()=>JSON.stringify(g.at); const ok=()=>{ if (g.party.pcs.some(p=>p.mainStatus!==1)) g.fail('dead at '+at()); }; for (let i=0;i<4;i++) g.answer(/^ok/i); for (let i=0;i<6;i++) await g.cast(i<3?3:4,Spell.RESIST_MAGIC,undefined,i); await g.toTown(32);
await beltTo(g,(x,y)=>x<=30,{run:()=>true}); g.say('past the hall '+at()+g.status()+g.hostiles(14).map(m=>m.getName()+m.curLoc.x+','+m.curLoc.y).join(' ')); ok(); if (g.townNum!==32) g.fail('town '+g.townNum);
g.clearAnswers(); g.answer(/climb|up|yes/i); await beltTo(g,(x,y)=>x===2&&y===2,{run:()=>true}); g.say('now '+g.townNum+at()+g.status()); if (g.townNum!==33) g.fail('not up '+at()); if (g.party.pcs.some(p=>p.mainStatus!==1)) g.fail('dead '+g.party.pcs.map(p=>p.mainStatus).join(''));
} };
