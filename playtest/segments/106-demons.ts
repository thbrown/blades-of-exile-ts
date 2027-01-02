import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '105-fort', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; await g.chores({id:'Habecker',train:'Yanmitho'}); await g.goSpot(1); g.say('day '+g.day); g.quiet=false; await g.talk('Levy','thef','orb','band'); for (let k=0;k<400&&g.day<160;k++) await g.wait(); g.say(g.status()); await g.goSpot(1); g.say('plot '+g.status()); 
} };
