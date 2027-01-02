import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '20-spiders', async run(g: PlayerAgent) {
g.quiet=true; await g.leave(); await g.toTown(129); await g.chores({train:'Voorn'}); await g.leave(); await g.toTown(131); await g.talk('Olga','purchase'); await g.goSpot(2,/yes/i); if (g.townNum!==135) g.fail('not Kneece '+g.townNum); g.say(g.foes()); g.answer(/yes|enter|step|through|onward/i); await g.hail('Purgatos'); g.clearAnswers(); g.quiet=false; await g.ask('device','factory','roach'); g.bye(); if (!g.party.specItems.has(38)) g.fail('no egg'); await g.goSpot(6,/yes/i); g.say(g.status());
} };
