import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '101-down', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.noExit.add(78); g.leaveFrozen=true; g.wary=0.35; g.patience=9000; await g.sneak(24,42,{near2:1}); g.noExit.delete(78); await g.leave(); g.say(g.status());
} };
