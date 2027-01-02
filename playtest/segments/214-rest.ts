import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '213-down', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.noExit.add(36); g.noExit.add(35); const at=()=>g.townNum+JSON.stringify(g.at); for (let k=0;k<20&&g.fitness()<0.97&&g.party.food>90;k++) { await g.sit(0.99,10).catch(()=>0); if (g.hostiles(9).length) await g.fight(); await g.heal(0.9); } g.say('rested '+at()+g.status()); if (g.fitness()<0.9) g.fail('tired');
g.say('boats '+g.party.boats.filter((b:any)=>b.exists!==false&&b.whichTown===36).map((b:any)=>JSON.stringify(b.loc??b)).join(' ')); g.say('spots '+[2,3,7,8,15,17,18,19].map(i=>{ try { const s=g.spot(i); return i+'@'+s.x+','+s.y; } catch { return i+'?'; } }).join(' '));
} };
