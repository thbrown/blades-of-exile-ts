import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '141-portal', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.noExit.add(134); await g.sweep({rest:0.4}); await g.heal(0.8); g.say(g.status()+g.foes()+g.party.pcs.map(p=>p.level+':'+p.skillPts).join()); g.noExit.delete(134); await g.leave(); g.say('out '+JSON.stringify(g.at)); const seen=new Map<string,number>(); for (let t=0;t<200;t++) for (const e of g.entrances(t)) { const p=g.path(e,{}); if (p) seen.set(t+' '+g.scen.towns[t]!.name+'@'+e.x+','+e.y,p.length); } g.say([...seen].sort((a,b)=>a[1]-b[1]).map(([a,b])=>a+':'+b).join(' | ')); g.say('cult '+JSON.stringify(g.entrances(49))+g.scen.towns[49]!.canFind);
} };
