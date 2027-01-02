import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '216-river', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.noExit.add(36); g.noExit.add(35); const at=()=>g.townNum+JSON.stringify(g.at); for (let k=0;k<8&&g.fitness()<0.9;k++) { await g.sit(0.97,8).catch(()=>0); if (g.hostiles(9).length) await g.fight(); } const s=g.spot(17); await g.go(s.x,s.y); g.say('door '+at()+' ter '+g.ter(28,7)+g.status()); const h=g.spot(7); for (let k=0;k<6&&g.at.x<38;k++) { await g.go(h.x,h.y).catch((e:any)=>{ if (/killed|lost/.test(String(e))) throw e; g.say('hall '+String(e).slice(0,120)); }); await g.heal(0.7); } g.say('hall '+at()+g.status()); if (g.at.x<38) g.fail('not taken '+at());
} };
