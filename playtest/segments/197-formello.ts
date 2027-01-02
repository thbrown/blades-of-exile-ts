import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '196-bunker', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; const at=()=>g.townNum+JSON.stringify(g.at); await g.leave(); await g.toTown(43); g.quiet=false; await g.talk('Flanagan','find'); g.quiet=true; await g.leave(); await g.toTown(86); g.say('cave '+at()+g.foes()); g.say(g.map(0,0,47,47));
} };
