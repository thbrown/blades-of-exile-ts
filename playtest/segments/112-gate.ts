import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '111-store', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.noExit.add(25); g.leaveFrozen=true; g.wary=0.35; g.patience=9000; const at=()=>JSON.stringify(g.at); for (let k=0;k<20&&g.ter(5,13)===129;k++) { const c=[5,4,3].find(i=>g.party.pcs[i]!.curSp>8)!; await g.cast(c,Spell.MOVE_MOUNTAINS,{x:5,y:13}); } await g.heal(0.9); await g.sneak(10,16,{near2:1}); g.say('south of the gate '+g.status()); await g.keys('N1 NE1'); g.say(at()); await g.keys('N1 NE1'); g.say(at()); if (g.at.x!==12) g.fail('not before the gate '+at());
g.quiet=false; g.answer(/attack/i); await g.keys('N1'); if (g.townNum===25) { g.answer(/attack/i); await g.keys('N1'); } g.clearAnswers(); g.say(g.townNum+at()+g.status()); if (g.townNum!==40) g.fail('gate stands');
} };
