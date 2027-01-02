import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '03-towntrip', async run(g: PlayerAgent) {
g.quiet=true; await g.toTown(45); await g.sweep(); await g.search(8); await g.sweep({locked:true}); await g.search(8); await g.leave();
await g.toTown(21); await g.identify('Habecker'); await g.trainWith('Yanmitho'); await g.leave('s'); await g.toTown(42); await g.sellTo('Elspeth'); g.say(g.pack());
await g.talk('Miles','purchase');
} };
