import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '248-vat1', async run(g: PlayerAgent) {
const DIR8=[[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1]]; const dash=async(x:number,y:number,n=120)=>{ const H=(g as any).hand, S0=(g as any); const t0=g.townNum; for (let k=0;k<n&&g.townNum===t0&&!g.outdoors&&(g.at.x!==x||g.at.y!==y);k++) { if (g.inFight) { H.endCombat(); await S0.settle(); } const p=g.townPath({x,y},{}); if (!p?.length) { await H.pause(); await S0.settle(); continue; } await H.move(DIR8.findIndex(([a,b])=>a===p[0]!.x-g.at.x&&b===p[0]!.y-g.at.y)); await S0.settle(); } };
const A=g as any; g.quiet=true; g.strict=true; const at=()=>g.townNum+JSON.stringify(g.at); const hp=()=>g.party.pcs.map(p=>p.curHealth+(p.mainStatus!==1?'DEAD':'')).join(); const ok=(w:string)=>{ if (g.party.pcs.some(p=>p.mainStatus!==1)) g.fail('dead '+w+' '+at()+hp()+' #'+g.full.length); };
const climb=async(id:number,t:number)=>{ g.clearAnswers(); g.answer(/Climb/); const s=g.spot(id); await dash(s.x,s.y,120); await A.settle(); g.clearAnswers(); if (g.townNum!==t) g.fail('no stair '+id+' '+at()+hp()+' #'+g.full.length); };
await climb(15,38); for (const [x,y] of [[46,46],[46,55],[51,56]]) { await dash(x!,y!,90); await g.heal(0.9); } ok('stage'); g.say('staged '+at()+hp()+' sp '+g.party.pcs.map(p=>p.curSp).join());
g.first=/Shaper|Keeper/; const near=()=>g.hostiles(12); 
for (let k=0;k<50&&g.townNum===38;k++) { if (near().length) { await g.fight(); ok('fight'); await g.heal(0.6); } else { const s=g.spot(17); g.clearAnswers(); g.answer(/Climb/); await dash(s.x,s.y,2); } } g.first=undefined as any;
g.say('end '+at()+hp()+g.status()); ok('end'); if (g.townNum!==64) g.fail('no down '+at()+' #'+g.full.length);
} };
