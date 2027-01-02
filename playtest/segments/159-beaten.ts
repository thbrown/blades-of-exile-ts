import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '158-vault', async run(g: PlayerAgent) {
g.quiet=true; g.strict=false; g.noExit.add(73); g.noExit.add(72); const A=g as any; const at=()=>JSON.stringify(g.at); const amb=()=>g.town.monsters.filter(m=>m.isAlive&&!/Raks|Drake|Cat/.test(m.getName())&&m.curLoc.y<12&&m.curLoc.x<20); g.say('items '+g.party.pcs[0]!.items.filter(i=>i&&i.variety).map(i=>i.fullName+(i.property?'*':'')).join()); g.say('ambush '+amb().map(m=>m.getName()+m.curLoc.x+','+m.curLoc.y+'h'+m.health+((m as any).active===2?'!':'')).join(' '));
await g.go(14,3,{fight:false}).catch(()=>0); const n0=amb().length;
for (let k=0;k<25&&amb().length;k++) { if (g.hostiles(8).length||g.inFight) { await g.fight(); await g.heal(0.7); await g.cure(); } else if (k<3) await g.sit(0.99,3); else { await g.go(13,7,{fight:true}).catch(()=>0); if (g.inFight||g.hostiles(8).length) await g.fight(); await g.go(14,3,{fight:true}).catch(()=>0); } if (g.party.pcs.some(p=>p.mainStatus!==1)) g.fail('dead, '+amb().length+' of '+n0+' left'); }
g.say('left '+amb().map(m=>m.getName()+m.curLoc.x+','+m.curLoc.y+'h'+m.health).join(' ')+at()+g.status()); if (g.party.pcs.some(p=>p.mainStatus!==1)) g.fail('dead');
} };
