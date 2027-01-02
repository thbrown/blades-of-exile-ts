import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '154-plug', async run(g: PlayerAgent) {
g.quiet=true; g.strict=false; g.leaveFrozen=true; g.noExit.add(73); g.noExit.add(72); const A=g as any; const R=()=>g.town.monsters.filter(m=>m.isAlive&&/Raks/.test(m.getName())&&m.curLoc.y<20); const S=A.session; const n0=R().length; await g.heal(0.9); await g.cure(); for (let k=0;k<4&&g.fitness()<0.85&&!R().some(m=>Math.hypot(m.curLoc.x-g.at.x,m.curLoc.y-g.at.y)<7);k++) await g.sit(0.9,6); for (const [x,y] of [[24,19],[23,19]]) { if (!g.inFight) await g.go(x!,y!,{fight:false}).catch(()=>0); } g.say('before '+JSON.stringify(g.at)+' '+R().map(m=>m.curLoc.x+','+m.curLoc.y).join(' ')+g.status()); if (!g.inFight&&!R().some(m=>m.curLoc.y===19)) await g.step('N').catch((e:any)=>g.say('door '+e)); g.say('door '+JSON.stringify(g.at)+' fight '+g.inFight); await g.begin();
// hand-played: two blessings from the mages, then blades, bolts and Wounds
for (let k=0;k<400&&g.inFight&&R().length;k++) { const u=A.univ, pc=u.currentPc, i=u.curPc; const t=R().filter(m=>S.canSeeLight(pc.combatPos,m.curLoc)<5).sort((a,b)=>a.health-b.health)[0]; const bl=g.party.pcs[0]!.status[Status.BLESS_CURSE]??0; if (!t) { const q=R()[0]!; if (i<3&&await A.stepToward(q.curLoc,1)) { await g.settle(); continue; } await g.stand(); continue; }
 if ((i===3||i===4)&&bl<7&&pc.curSp>=8&&pc.ap>=1) { await A.combatCast(Spell.BLESS_MAJOR); await g.settle(); continue; }
 if (i===5&&pc.curSp>=3&&pc.ap>=1) { const low=g.party.pcs.filter(p=>p.mainStatus===1&&p.curHealth<p.maxHealth*0.35).length; await A.combatCast(low>=2&&pc.curSp>=8?Spell.HEAL_ALL:Spell.WOUND, low>=2&&pc.curSp>=8?undefined:[t.curLoc]); await g.settle(); continue; }
 if (i===2&&pc.ap>=3&&(g as any).hand.handleMissile()) { await (g as any).hand.fireMissileAt(t.curLoc); await g.settle(); continue; }
 if (i<3) { const d=Math.max(Math.abs(t.curLoc.x-pc.combatPos.x),Math.abs(t.curLoc.y-pc.combatPos.y)); if (d<=1&&pc.ap>=1) { await (g as any).hand.combatMove(t.curLoc); await g.settle(); continue; } if (d>1&&await A.stepToward(t.curLoc,1)) { await g.settle(); continue; } }
 await g.stand(); }

if (g.inFight) { g.leaveFrozen=true; await g.fight(); }
g.say('left '+R().map(m=>m.curLoc.x+','+m.curLoc.y+'h'+m.health+((m as any).active===2?'!':'')).join(' ')+' of '+n0+g.status()); if (g.party.pcs.some(p=>p.mainStatus!==1)) g.fail('dead'); if (R().length) g.fail('one left');
} };
