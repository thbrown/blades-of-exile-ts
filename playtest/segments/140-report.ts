import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '139-home', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; await g.leave(); await g.mount(40); await g.toTown(21); await g.goSpot(1); g.quiet=false; await g.talk('Berra','evid','evid'); await g.talk('Levy','rewa'); g.quiet=true; await g.chores({id:'Habecker',train:'Yanmitho'}); await g.goSpot(1); g.say('items '+[...g.party.specItems].join()+g.pack().slice(0,700)+g.status()); g.say(JSON.stringify([87,68,69,32,168,169].map(t=>[t,g.scen.towns[t]?.name,g.scen.towns[t]?.canFind])));
} };
