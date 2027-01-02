import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '212-tinraya', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; const A=g as any; const at=()=>g.townNum+JSON.stringify(g.at); g.answer(/down|climb|yes|descend/i); for (const d of [5,7,0,0,0,0]) { if (g.townNum!==35) break; if (A.inFight) { A.hand.endCombat(); await A.settle(); } await A.hand.move(d); await A.settle(); g.say(d+at()+g.party.pcs.map(p=>p.curHealth).join()+g.full.slice(-1)); } g.clearAnswers(); if (g.townNum!==36) g.fail('not down '+at()); if (g.party.pcs.some(p=>p.mainStatus!==1)) g.fail('dead'); g.say(g.status()+g.foes()); g.say(g.map(0,0,63,63));
} };
