import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '33-horde', async run(g: PlayerAgent) {
g.quiet=true; g.noExit.add(101); g.forbid=(x,y)=>g.townNum===101&&x===g.spot(6,101).x&&y===g.spot(6,101).y; await g.go(28,28); const ok=await g.cast(5,108 as never,{x:28,y:25}); g.say('ritual2 '+ok+' '+g.full.slice(-3).join('/')); g.say(g.who()); await g.go(9,9); await g.sit(0.97,40); await g.go(5,9); g.say(g.status());
} };
