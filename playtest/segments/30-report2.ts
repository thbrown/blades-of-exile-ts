import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '29-fare', async run(g: PlayerAgent) {
g.quiet=true; await g.leave(); await g.toTown(129); await g.chores({train:'Voorn'}); await g.leave(); await g.toTown(127); await g.talk('Martha','purchase'); await g.goSpot(1,/yes/i); if (g.townNum!==126) g.fail('no ferry'); await g.leave();
await g.toTown(21); await g.goSpot(1); g.quiet=false; await g.talk('Berra','evidence'); await g.talk('Levy','reward'); g.quiet=true; await g.home();
await g.leave('s'); await g.toTown(40); await g.goSpot(2,/yes/i); await g.sit(0.9,10); g.quiet=false; await g.talk('Solberg','reward'); await g.talk(31,'earn'); g.quiet=true; await g.goSpot(11,/yes/i); await g.leave(); await g.toTown(21); g.say('items '+[...g.party.specItems].join()); g.say(g.pack(3));
} };
