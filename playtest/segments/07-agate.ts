import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '06-unicorns', async run(g: PlayerAgent) {
g.quiet=true; await g.leave('n'); await g.toTown(90); await g.sweep({rest:0.5});  if (g.townNum===46) await g.sweep({rest:0.5, skip:/Spider|Jordan/});
for (const i of [14,15,16,17]) { try { const s=g.spot(i); g.say(`${i} ${JSON.stringify(s)} ${g.path(s)?.length}`);} catch {} }
} };
