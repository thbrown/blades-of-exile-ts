import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '27-heart', async run(g: PlayerAgent) {
g.quiet=true; await g.toTown(4); g.quiet=false; await g.talk('Bernathy','mission'); g.quiet=true; await g.chores({id:'Sara',sell:['Grunders','Begbie']}); await g.hail('Rippel'); await g.ask('food'); await g.buy('Cured',0,4); g.bye(); await g.leave(); await g.toTown(129); await g.chores({train:'Voorn'}); g.say(g.pack());
} };
