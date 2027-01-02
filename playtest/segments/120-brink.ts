import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '119-down', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.noExit.add(74); g.noExit.add(75); g.leaveFrozen=true; g.wary=0.35; g.patience=9000; await g.sneak(14,25,{near2:1}); g.say(g.status()); if (Math.min(...g.party.pcs.map(p=>p.curHealth/p.maxHealth))<0.9) await g.heal(0.95); if (g.party.pcs.reduce((a,p)=>a+p.curSp,0)<270) { await g.sit(0.95,20); } g.say(g.status()+g.foes()); if (g.party.pcs.reduce((a,p)=>a+p.curSp,0)<260) g.fail('dry');
} };
