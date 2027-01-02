import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '103-back', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; const at=()=>JSON.stringify(g.at); g.answer(/yes|pay|take/i); await g.go(301,452).catch(()=>0); if (g.at.x<305) { await g.go(301,451).catch(()=>0); await g.keys('S1'); } g.clearAnswers(); g.say(at()); if (g.at.x<308) g.fail('boat 2 '+at()); g.answer(/yes|pay|take/i); await g.go(311,443); await g.keys('W1'); g.clearAnswers(); g.say(at()); if (g.at.x>308) g.fail('boat 1 '+at());
await g.toTown(145); await g.go(24,7); g.answer(/yes|wait/i); await g.keys('N1'); g.clearAnswers(); if (g.townNum!==143) g.fail('no ferry '+g.townNum+at()); g.say(g.status()); 
const seen=new Map<string,number>(); const sv=g; 
} };
