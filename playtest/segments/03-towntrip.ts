import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '02-goblins', async run(g: PlayerAgent) {
g.quiet=true;
await g.leave(); await g.toTown(21); await g.identify('Habecker'); await g.trainWith('Yanmitho');
await g.leave('s'); await g.toTown(42); await g.sellTo('Elspeth'); await g.leave();
} };
