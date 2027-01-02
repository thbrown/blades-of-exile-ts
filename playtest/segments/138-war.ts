import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '137-crystal', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.leaveFrozen=true; g.splits=/Doomguard/; g.noBless=true; g.patience=15000; g.noExit.add(103); const C=g.spot(1); await g.step('SE'); g.answer(/ok/i); g.answer(/smash|yes|break|destroy/i); await g.step('E'); g.clearAnswers(); if (g.at.x!==8) g.fail('not smashed '+JSON.stringify(g.at)); const n0=[...g.party.specItems].length;
const mode=Number(process.env.M??0); if (mode===0) await g.fight(); g.answer(/ok|take|yes/i); for (let k=0;k<6&&[...g.party.specItems].length===n0;k++) { await g.step(k%2?'E':'W'); if (g.inFight) await g.fight(); } g.clearAnswers(); g.say('shards '+[...g.party.specItems].join()+g.status()+g.foes()); if ([...g.party.specItems].length===n0) g.fail('no shards '+JSON.stringify(g.at));
if (mode===1) await g.fight(); const E=g.spot(14); await g.sneak(E.x-1,E.y,{near2:1}); g.answer(/climb|yes|up|return/i); await g.go(E.x,E.y).catch(()=>0); g.clearAnswers(); if (g.townNum!==54) g.fail('not out '+g.townNum+JSON.stringify(g.at)); g.say(g.status());
} };
