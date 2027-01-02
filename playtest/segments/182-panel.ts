import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '181-rest', async run(g: PlayerAgent) {
const { beltTo } = await import('../belts'); g.quiet=true; g.strict=false; const at=()=>JSON.stringify(g.at); g.first=/Demon Golem/; for (let i=0;i<4;i++) g.answer(/^ok/i); const ok=(w:string)=>{ if (g.townNum!==33) g.fail(w+' town '+g.townNum); if (g.party.pcs.some(p=>p.mainStatus!==1)) g.fail('dead '+w+' at '+at()); };
await beltTo(g,(x,y)=>Math.max(Math.abs(x-52),Math.abs(y-50))<=1,{run:(x,y)=>!(x>=48&&x<=58&&y>=48)}); ok('panel'); await g.heal(0.7); g.say('by the panel '+at()+g.status()); g.clearAnswers(); (g as any).nums.push(5,7,0); g.quiet=false; await g.goSpot(21).catch((e:any)=>g.say('panel '+e)); g.quiet=true; g.clearAnswers(); g.say('belts '+g.ter(5,51)+','+g.ter(6,51)+at()+g.status()); ok('after'); if (g.ter(5,51)!==249) g.fail('belts not set');
} };
