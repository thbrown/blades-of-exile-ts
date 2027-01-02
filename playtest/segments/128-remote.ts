import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '127-dorngas', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; await g.leave(); await g.mount(); await g.go(57,68,{near:1}); await g.dismount(); await g.camp(); await g.toTown(72); g.say(JSON.stringify(g.at)+g.foes()); g.say(g.map(0,0,47,47));
} };
