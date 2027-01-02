import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '106-demons', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; await g.leave('s'); await g.toTown(40); g.answer(/yes/i); await g.goSpot(2,/yes/i); g.say(g.townNum+JSON.stringify(g.at)); if (g.townNum!==25) g.fail('not the tower'); g.say(g.status()+g.foes());
} };
