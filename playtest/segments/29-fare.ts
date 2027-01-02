import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '28-bernathy', async run(g: PlayerAgent) {
g.quiet=true; await g.leave(); await g.toTown(4); await g.sellTo('Grunders'); await g.identify('Sara'); await g.sellTo('Grunders'); await g.identify('Sara'); await g.sellTo('Grunders'); await g.hail('Rippel'); await g.ask('food'); await g.buy('Cured',0,5); g.bye(); g.say(g.pack()); if (g.party.gold<60) g.fail('broke'); 
} };
