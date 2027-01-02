import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '25-control', async run(g: PlayerAgent) {
g.quiet=true; g.noExit.add(27); await g.sit(0.95,40); await g.goSpot(22,/pull|yes/i); await g.goSpot(24,/pull|yes/i); for (let i=0;i<14;i++) await g.pauseOnce(); for (const id of [16,15,18,17]) await g.goSpot(id,/yes/i); await g.sit(0.95,40); g.say(g.status()); g.say(g.map(0,0,42,46)); g.say(JSON.stringify([g.spot(5),g.spot(2),g.spot(19)]));
} };
