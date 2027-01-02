import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '50-lorelei', async run(g: PlayerAgent) {
g.quiet=true; await g.leave(); await g.go(230,269); await g.go(229,269); await g.camp(); await g.toTown(30); g.say(g.foes()); for (const i of [14,21,23,24,25,26]) g.say(i+JSON.stringify(g.spot(i)));
} };
