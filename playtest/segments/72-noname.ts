import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '71-krizsan', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; await g.leave(); await g.toTown(0); g.say('day '+g.day+' '+g.who(/Strange|Wizard/)); await g.talk(90,'magi','dedi','loca'); g.say('zkal '+g.scen.towns[70]!.canFind+' gold '+g.party.gold); if (!g.scen.towns[70]!.canFind) g.fail('not sold'); 
} };
