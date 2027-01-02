import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '136-stairs', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.leaveFrozen=true; g.splits=/Doomguard/; g.patience=9000; g.noExit.add(103); g.forbid=(x,y)=>g.townNum===103&&Math.max(Math.abs(x-9),Math.abs(y-17))<=2; const D=()=>g.town.monsters.filter(m=>m.isAlive&&/Doom/.test(m.getName()));
g.answer(/ok/i); await g.sneak(6,15,{near2:1}); g.clearAnswers(); g.say('west of it '+JSON.stringify(g.at)+g.status()+g.foes()+D().map(m=>(m as any).active)); if (D().length!==1||(D()[0] as any).active===2) g.fail('it woke'); if (g.party.pcs.reduce((a,p)=>a+p.curSp,0)<180) g.fail('dry'); await g.heal(0.9);
} };
