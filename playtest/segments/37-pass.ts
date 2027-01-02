import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '36-sharimik', async run(g: PlayerAgent) {
g.quiet=true; await g.talk('Levin','miss'); g.quiet=false; await g.talk('Corie','miss'); await g.talk('Knight','miss'); g.quiet=true; await g.hail('Ehrenfeld'); await g.ask('purc'); await g.buy('Iron Chain Mail',0,1); await g.buy('Iron Chain Mail',1,1); g.bye(); await g.outfit(); await g.hail('Ginny'); await g.ask('food'); await g.buy('Iron Rations',0,6); g.bye(); await g.trainWith('Starcap'); g.say(g.status()); g.say(JSON.stringify(g.entrances(28)));
} };
