import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '55-fort', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; await g.leave('s'); await g.toTown(42); g.say(g.status()); g.quiet=false; await g.hail('Gointz'); await g.ask('boat','purc'); g.bye(); g.say('gold '+g.party.gold+' '+JSON.stringify(g.party.boats[8]));
} };
