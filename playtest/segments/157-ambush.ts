import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '156-corridor', async run(g: PlayerAgent) {
g.quiet=true; g.strict=false; g.noExit.add(73); g.noExit.add(72); const at=()=>JSON.stringify(g.at);
await g.go(13,7,{fight:false}); await g.step('N').catch((e:any)=>g.say('n '+e)); g.say('sprung '+at()+' '+g.hostiles(12).map(m=>m.getName()+m.curLoc.x+','+m.curLoc.y).join(' ')); for (let k=0;k<12&&g.hostiles(12).filter(m=>!/Raks/.test(m.getName())).length;k++) { await g.fight().catch((e:any)=>g.say('f '+String(e).slice(0,80))); if (g.party.pcs.some(p=>p.mainStatus!==1)) g.fail('dead'); await g.heal(0.6); if (!g.inFight) await g.sit(0.5,2).catch(()=>0); }
g.say('after '+at()+g.status()+g.hostiles(12).map(m=>m.getName()+m.curLoc.x+','+m.curLoc.y+'h'+m.health).join(' ')); if (g.party.pcs.some(p=>p.mainStatus!==1)) g.fail('dead'); if (g.hostiles(12).length) g.fail('still fighting');
} };
