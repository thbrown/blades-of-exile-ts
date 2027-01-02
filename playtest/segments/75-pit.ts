import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '74-foxfire', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; await g.leave(); await g.mount(); await g.go(260,130,{near:2}); await g.dismount(); await g.camp(); await g.toTown(76); g.say('day '+g.day+' '+g.foes()); g.say('stairs '+g.path({x:18,y:43})?.length);
} };
