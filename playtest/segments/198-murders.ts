import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '197-formello', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; const at=()=>g.townNum+JSON.stringify(g.at); for (let i=0;i<4;i++) g.answer(/yes|enter|onward|climb|go|squeeze|crawl|ok/i); for (const s of [6,7]) { for (let k=0;k<6;k++) { const p=g.spot(s); await g.go(p.x,p.y).catch((e:any)=>{ if (/killed|lost/.test(String(e))) throw e; g.say(s+' '+String(e).slice(0,140)); }); if (g.at.x===p.x&&g.at.y===p.y) break; } g.say('spot '+s+at()+g.party.pcs.map(p=>p.curHealth).join()+g.foes()); await g.heal(0.7); } g.clearAnswers(); g.say('key '+[...g.party.specItems].join()+' '+g.full.slice(-3).join('/')); g.say(g.status());
} };
