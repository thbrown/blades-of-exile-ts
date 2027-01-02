import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '35-out', async run(g: PlayerAgent) {
g.quiet=true; await g.toTown(8); await g.sellTo('Grove'); await g.identify('Spragins'); await g.sellTo('Grove'); g.say(g.pack()); g.say(g.status()); await g.talk('Levin','miss','disp'); g.say(g.status());
} };
