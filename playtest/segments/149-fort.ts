import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '148-home', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; await g.leave(); await g.toTown(21); await g.goSpot(1); g.quiet=false; await g.talk('Levy','rewa'); g.quiet=true; await g.chores({id:'Habecker',train:'Yanmitho'}); g.say(g.pack()); g.say(g.party.pcs.map(p=>p.level+':'+p.skillPts+':'+p.skill(Skill.PRIEST_SPELLS)+':dex'+p.skill(Skill.DEXTERITY)).join());
} };
