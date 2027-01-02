import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '127-dorngas', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; await g.cure(); await g.leave(); await g.mount(40); await g.toTown(12); await g.chores({sell:['Kendra'],train:'Yukiko'}); await g.leave(); await g.mount(40); await g.toTown(54); g.say(g.status()+JSON.stringify(g.at)+g.foes());
} };
