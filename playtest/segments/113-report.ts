import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '112-gate', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; await g.leave(); await g.toTown(21); await g.goSpot(1); g.quiet=false; await g.talk('Levy','rewa'); await g.talk('Berra','evid'); g.quiet=true; await g.home(); await g.chores({id:'Habecker',train:'Yanmitho'}); g.say(g.pack()); g.say('items '+[...g.party.specItems].join()+' '+g.status());
} };
