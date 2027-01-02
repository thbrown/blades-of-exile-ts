import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '171-spire1', async run(g: PlayerAgent) {
g.quiet=true; g.strict=false; const at=()=>JSON.stringify(g.at); g.noExit.delete(168); await g.leave(); if (g.fitness()<0.95) await g.camp(); for (let k=0;k<3&&g.fitness()<0.95;k++) await g.camp(); g.say('camped '+g.status()); for (let i=0;i<4;i++) g.answer(/^yes|^attack|sneak/i); await g.mount(20).catch(()=>0); await g.toTown(169); const C=()=>g.town.monsters.find(m=>m.isAlive&&/Crystal/.test(m.getName())); const G=()=>g.town.monsters.filter(m=>m.isAlive&&/Golem/.test(m.getName()));
for (let k=0;k<60&&C()&&!(g as any).outdoors;k++) { if (g.party.pcs.some(p=>p.mainStatus!==1)) g.fail('dead, golems left '+G().length+' crystal '+C()?.health); if (g.inFight||g.hostiles(7).some(m=>/Golem/.test(m.getName()))) { await g.fight().catch((e:any)=>{ if (/killed/.test(String(e))) throw e; }); await g.heal(0.6); continue; } const c=C()!; await g.go(c.curLoc.x,c.curLoc.y,{near:3,fight:true,max:4} as any).catch((e:any)=>g.say('go '+String(e).slice(0,80))); }
g.say('crystal '+(C()?.health??'gone')+' golems '+G().map(m=>m.health).join()+at()+g.status()+g.full.slice(-6).join('/').slice(0,400)); if (g.party.pcs.some(p=>p.mainStatus!==1)) g.fail('dead'); if (C()) g.fail('crystal stands '+C()!.health);

} };
