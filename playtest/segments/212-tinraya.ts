import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '211-keep', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.noExit.add(35); const at=()=>g.townNum+JSON.stringify(g.at); await g.keys('W1'); if (g.townNum!==35) await g.toTown(35); g.say('in '+at()+g.foes()); const LO={locked:true} as any; for (let k=0;k<12&&(g.at.x!==46||g.at.y!==49);k++) { await g.go(46,49,LO).catch((e:any)=>{ if (/killed|lost/.test(String(e))) throw e; g.say('go '+String(e).slice(0,120)); }); await g.heal(0.75); } g.say('barrier '+at()+g.status()); if (g.at.y!==49) g.fail('not there '+at()); await g.dispel(46,50);
if (g.party.pcs.some(p=>p.mainStatus!==1)) g.fail('dead'); g.say('before the rune '+JSON.stringify(g.spot(16))+JSON.stringify(g.spot(14)));
} };
