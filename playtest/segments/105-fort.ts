import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '104-storm', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; await g.leave(); await g.mount(40); await g.toTown(21); g.say(g.status()+JSON.stringify(g.at)); g.say('items '+[...g.party.specItems].join());
} };
