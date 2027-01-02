import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '190-level3', async run(g: PlayerAgent) {
const { beltTo } = await import('../belts'); g.quiet=true; g.strict=false; g.noExit.add(60); const at=()=>JSON.stringify(g.at); g.first=/Jeweled/; const aw=()=>g.town.monsters.filter(m=>m.isAlive&&(m as any).active===2).map(m=>m.getName().slice(0,9)+m.curLoc.x+','+m.curLoc.y+'h'+m.health).join(' '); for (let i=0;i<6;i++) g.answer(/^ok|yes|enter|step/i); const ok=(w:string)=>{ if (g.townNum!==60) g.fail(w+' town '+g.townNum); if (g.party.pcs.some(p=>p.mainStatus!==1)) g.fail('dead '+w+' '+at()+' hp '+g.party.pcs.map(p=>p.curHealth).join()); };
await beltTo(g,(x,y)=>x>=9&&x<=11&&y>=20&&y<=25,{run:()=>true,pick:3,heal:0.5}); ok('belts1'); for (let k=0;k<8;k++) if (g.hostiles(9).length) await g.fight(); ok('west'); g.say('west side '+at()+g.status()+aw());
} };
