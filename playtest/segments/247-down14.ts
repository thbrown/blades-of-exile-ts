import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '246-raid', async run(g: PlayerAgent) {
const DIR8=[[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1]]; const dash=async(x:number,y:number,n=120)=>{ const H=(g as any).hand, S0=(g as any); const t0=g.townNum; for (let k=0;k<n&&g.townNum===t0&&!g.outdoors&&(g.at.x!==x||g.at.y!==y);k++) { if (g.inFight) { H.endCombat(); await S0.settle(); } const p=g.townPath({x,y},{}); if (!p?.length) { await H.pause(); await S0.settle(); continue; } await H.move(DIR8.findIndex(([a,b])=>a===p[0]!.x-g.at.x&&b===p[0]!.y-g.at.y)); await S0.settle(); } };
const A=g as any; g.quiet=true; g.strict=true; const at=()=>g.townNum+JSON.stringify(g.at); if (g.outdoors) await g.toTown(38); const hp=()=>g.party.pcs.map(p=>p.curHealth+(p.mainStatus!==1?'DEAD':'')).join(); 
for (const p of g.party.pcs) void p; g.answer(/Climb/,/Climb/); const s=g.spot(14); await dash(11,31,20); g.say('a '+at()+hp()); await dash(s.x,s.y,160); await A.settle();
g.say('end '+at()+' '+hp()+' | '+g.full.slice(-3).join(' | ')); if (g.party.pcs.some(p=>p.mainStatus!==1)) g.fail('dead '+at()+' #'+g.full.length); if (g.townNum!==64) g.fail('not down '+at()+' '+hp()+' #'+g.full.length); g.say(g.status());
} };
