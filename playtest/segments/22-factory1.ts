import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '21-egg', async run(g: PlayerAgent) {
g.quiet=true; await g.leave(); await g.toTown(4); await g.chores({sell:['Grunders'],food:['Rippel','food','Trav']}); await g.leave(); await g.toTown(26); g.say(g.foes()); await g.sweep({rest:0.5}); g.say(g.status()+g.xp()); await g.search(20); g.say(g.status());
} };
