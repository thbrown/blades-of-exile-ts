import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '57-blessing', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; const b=g.party.boats[8]!; await g.go(b.loc.x,b.loc.y); await g.go(3,24); await g.keys('W6'); if (g.townNum===41) g.fail('still in town'); await g.toTown(21); await g.home(); g.say(g.status());
} };
