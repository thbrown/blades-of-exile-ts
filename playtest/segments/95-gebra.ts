import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '94-bolts', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; await g.mount(40); await g.toTown(143); g.say(g.status()+JSON.stringify(g.at)); await g.talk('Laika','tick'); await g.go(24,42); g.answer(/yes/i); await g.keys('S1'); g.clearAnswers(); if (g.townNum!==145) await g.keys('S1'); if (g.townNum!==145) g.fail('no ferry'); g.say(g.status());
} };
