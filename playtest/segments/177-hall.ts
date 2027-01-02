import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '176-tower', async run(g: PlayerAgent) {
g.quiet=true; g.strict=false; const A=g as any; const at=()=>JSON.stringify(g.at); const G=()=>g.town.monsters.filter(m=>m.isAlive&&/Golem/.test(m.getName())&&m.curLoc.x>=43&&m.curLoc.y>24&&m.curLoc.y<41);
for (let i=0;i<30;i++) g.answer(/^yes|^attack|sneak|^ok/i); let n=99; const alive=()=>g.party.pcs.every(p=>p.mainStatus===1); g.first=/Demon Golem/; const DG=()=>g.town.monsters.filter(m=>m.isAlive&&/Demon G/.test(m.getName())).length; let stall=0, last=99;
for (let round=0;round<2;round++) { for (let i=0;i<6;i++) await g.cast(i<3?3:4,Spell.RESIST_MAGIC,undefined,i); await g.toTown(32); n=G().length; if (round%3===0) g.say('round '+round+' golems '+n+' day '+g.day); if (n>=last) stall++; else stall=0; last=n; if (n<=2) break; if (stall>5) break;
 const need=0.5; const d0=DG(); g.bail=()=>!alive()||DG()<d0||g.party.pcs.some(p=>p.curHealth<p.maxHealth*need)||g.party.pcs[5]!.curSp<8||g.party.pcs[3]!.status[Status.MAGIC_RESISTANCE]===0;
 for (let k=0;k<25&&!g.bail();k++) { if (g.hostiles(12).length) await g.fight(); else await g.wait(); } const h=g.party.pcs.map(p=>p.curHealth).join();
 g.bail=()=>true; for (let k=0;k<8&&!g.outdoors;k++) { if ((g as any).inFight) { A.hand.endCombat(); await A.settle(); } await A.hand.move(2); await A.settle(); } if (!alive()) g.fail('dead in round '+round+' demons '+(g.outdoors?'?':DG())+' of '+d0+' hp '+h); if (!g.outdoors) g.fail('could not get out '+at()); g.say('got out, '+h); g.bail=null; for (let k=0;k<3&&g.fitness()<0.97;k++) await g.camp(); if (!alive()) g.fail('dead in camp'); }
g.clearAnswers(); g.bail=null; g.first=null; g.say('hall '+n+at()+g.status()); if (n>=19) g.fail('golems '+n);
} };
