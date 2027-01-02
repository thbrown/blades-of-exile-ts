import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '157-ambush', async run(g: PlayerAgent) {
g.quiet=true; g.strict=false; g.noExit.add(73); g.noExit.add(72); const at=()=>JSON.stringify(g.at); const foes=()=>g.hostiles(14).filter(m=>!/Raks|Drake/.test(m.getName())).map(m=>m.getName()+m.curLoc.x+','+m.curLoc.y+'h'+m.health).join(' ');
for (const p of [[13,5],[13,4],[13,2]]) { if (g.inFight) await g.fight(); await g.go(p[0]!,p[1]!,{fight:true} as any).catch((e:any)=>g.say(p+' '+String(e).slice(0,120))); if (g.party.pcs.some(p=>p.mainStatus!==1)) g.fail('dead'); }
if (g.inFight) await g.fight(); await g.heal(0.9); g.say('inside '+at()+' '+foes()+g.status()); if (g.party.pcs.some(p=>p.mainStatus!==1)) g.fail('dead');
} };
