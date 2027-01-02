import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '09-jordan', async run(g: PlayerAgent) {
g.quiet=true; await g.goSpot(14,/yes|climb|ascend|up/i); g.noExit.add(90); await g.sweep({spots:false}); await g.leave(); await g.toTown(0); await g.sellTo('Jinx'); await g.leave(); await g.home(); g.say(g.pack());
} };
