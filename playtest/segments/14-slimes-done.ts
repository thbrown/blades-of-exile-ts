import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '13-alien', async run(g: PlayerAgent) {
g.quiet=true; for (const sp of [23,26]) { if (g.townNum!==23) break; await g.maybe(()=>g.goSpot(sp,/climb/i)); } await g.leave(); await g.toTown(0); g.quiet=false; await g.talk('Arbuckle','mission'); g.quiet=true; await g.sellTo('Jinx'); await g.hail('Herron'); await g.ask('food'); await g.buy('Crude Rations',0,8); g.bye(); await g.leave(); 
await g.toTown(21); await g.goSpot(1); g.quiet=false; await g.talk('Anaximander','plague','mission','surface','explore','reward'); await g.talk('Berra','evidence'); await g.talk('Levy','reward'); g.quiet=true; await g.home(); g.say(g.pack());
} };
