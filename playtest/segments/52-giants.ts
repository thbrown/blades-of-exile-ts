import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '51-gcaves', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; await g.sweep({rest:0.82,skip:/Eyebeast/}); await g.sit(0.6,20); g.say(g.foes()); g.say(g.status());
} };
