import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '222-out', async run(g: PlayerAgent) {
const A=g as any; g.quiet=true; g.strict=true; const at=()=>JSON.stringify(g.at); const left=()=>A.party.outC.filter((o:any)=>o.exists&&Math.abs(A.party.outdoorCorner.x*48+o.mLoc.x-g.at.x)<8&&Math.abs(A.party.outdoorCorner.y*48+o.mLoc.y-g.at.y)<8).length; await g.heal(0.99); await g.keys('W1'); await g.keys('W1'); await g.heal(0.95); await g.keys('NW1'); await g.keys('N2');
const n0=left(); for (let k=0;k<30&&!g.inFight;k++) { await A.hand.pause(); await A.settle(); } if (!g.inFight) g.say('no fight, left '+left()); else await g.fight(); if (g.party.pcs.some(p=>p.mainStatus!==1)) g.fail('dead'); await g.heal(0.85); await g.cure(); g.say('beat one, '+n0+'>'+left()+at()+g.status()); if (left()!==2) g.fail('left '+left()); if (g.party.pcs[5]!.curSp<45) g.fail('spent '+g.party.pcs[5]!.curSp);
} };
