import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '177-hall', async run(g: PlayerAgent) {
g.quiet=true; g.strict=false; const A=g as any; const at=()=>JSON.stringify(g.at); const G=()=>g.town.monsters.filter(m=>m.isAlive&&/Golem/.test(m.getName())&&m.curLoc.x>=43&&m.curLoc.y>24&&m.curLoc.y<41); const aw=()=>g.town.monsters.filter(m=>m.isAlive&&!m.isFriendly&&(m as any).active===2); const mv=async(d:number)=>{ await A.hand.move(d); await A.settle(); };
for (let i=0;i<30;i++) g.answer(/^yes|^attack|sneak|^ok/i); let n=99; const alive=()=>g.party.pcs.every(p=>p.mainStatus===1); g.first=/Demon Golem/; let stall=0, last=99;
for (let round=0;round<4;round++) { await g.toTown(32); n=G().length; g.say('round '+round+' golems '+n+' day '+g.day); if (n>=last) stall++; else stall=0; last=n; if (n<=5||stall>3) break;
 for (let k=0;k<12&&!aw().length&&g.at.x>50;k++) await mv(6); 
 for (let k=0;k<9&&g.at.x<59;k++) { await mv(2); if (g.inFight) { A.hand.endCombat(); await A.settle(); } }
 for (let k=0;k<3&&!g.outdoors&&g.at.y>29;k++) await mv(0);
 for (let i=0;i<6;i++) if (!g.hostiles(5).length) await g.cast(i<3?3:4,Spell.RESIST_MAGIC,undefined,i);
 g.bail=()=>!alive()||g.party.pcs.some(p=>p.curHealth<p.maxHealth*0.45)||g.party.pcs[5]!.curSp<8;
 for (let k=0;k<30&&!g.outdoors&&!g.bail();k++) { if (g.hostiles(9).length) await g.fight(); else { await A.hand.pause(); await A.settle(); if (!aw().length) break; } } const h=g.party.pcs.map(p=>p.curHealth).join();
 g.bail=()=>true; for (let k=0;k<14&&!g.outdoors;k++) { if (g.inFight) { A.hand.endCombat(); await A.settle(); } await mv(2); } if (!alive()) g.fail('dead in round '+round+' golems '+n+'>'+(g.outdoors?'?':G().length)+' hp '+h); if (!g.outdoors) g.fail('could not get out '+at()); g.say('got out, '+h); g.bail=null; for (let k=0;k<3&&g.fitness()<0.97;k++) await g.camp(); if (!alive()) g.fail('dead in camp'); }
g.clearAnswers(); g.bail=null; g.first=null; g.say('hall '+n+at()+g.status()); if (n>13) g.fail('golems '+n);
} };
