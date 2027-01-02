import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '95-gebra', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; const at=()=>JSON.stringify(g.at); await g.leave('s'); g.say(at()); g.answer(/yes|pay|take/i); await g.go(306,439); await g.keys('S1'); g.clearAnswers(); g.say(at()); if (g.at.x<308) g.fail('boat 1'); await g.go(313,450); g.answer(/yes|pay|take/i); await g.keys('SW1'); g.clearAnswers(); g.say(at()); if (g.at.x>305) g.fail('boat 2'); await g.go(301,461); g.say(g.status());
await g.go(308,464); await g.keys('E2 NE1 SE2 NE2 SE1 E2'); g.say('stones '+at()); if (g.at.x<317) g.fail('stones'); await g.go(331,464); g.say(g.status());
} };
