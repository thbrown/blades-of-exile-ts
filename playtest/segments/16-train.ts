import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '15-magi', async run(g: PlayerAgent) {
g.quiet=true; const h=g.hasItem(/Strong Skill/); if (h) { g.give(h[0],h[1],3); const i=g.party.pcs[3]!.items.findIndex(x=>/Strong Skill/.test(x.fullName)); await g.useItem(3,i); }
await g.leave(); await g.toTown(21); await g.home();
} };
