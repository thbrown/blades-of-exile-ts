import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '23-retrain', async run(g: PlayerAgent) {
g.quiet=true; await g.toTown(26); g.shun=/Basilisk|Shambler/; g.noExit.add(26); await g.go(51,12); await g.sit(0.95,40); g.say(g.status());
} };
