import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '70-judith', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; await g.leave(); await g.toTown(127); await g.talk('Martha','purchase'); await g.goSpot(1,/yes/i); if (g.townNum!==126) g.fail('no ferry'); await g.leave(); const d=g.day%3; await g.toTown(d===1?0:120); g.say('day '+g.day+' '+g.who(/Strange|Wizard/)); g.say(g.status());
} };
