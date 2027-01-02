import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '01-fort', async run(g: PlayerAgent) {
g.quiet=true; await g.leave('s'); await g.toTown(44); await g.sweep({skip:/Chitrach/}); await g.search(5);
} };
