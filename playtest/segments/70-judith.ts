import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '69-out', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; await g.leave(); await g.toTown(130); g.quiet=false; await g.talk('Judith','arti','loca'); g.say('pit '+g.scen.towns[76]!.canFind+' day '+g.day+' gold '+g.party.gold); if (!g.scen.towns[76]!.canFind) g.fail('not sold'); 
} };
