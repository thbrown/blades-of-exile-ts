import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: 'h25', async run(g: PlayerAgent) {
g.quiet=true; await g.leave(); await g.camp(); await g.toTown(28); if (g.fitness()<0.5) g.fail("arrived worn");
g.say(g.foes()); await g.goSpot(2,/yes/i,/yes/i); g.say(JSON.stringify(g.at)); for(let i=0;i<27;i++) await g.pauseOnce(); g.say(g.map(44,40,62,60)); await g.goSpot(5); g.say(JSON.stringify(g.at)+g.pack(0)); for(let i=0;i<27;i++) await g.pauseOnce(); g.answer(/yes/i); await g.talk('Vothkaro','here'); g.say('stage '+JSON.stringify(g.at)); 
await g.goSpot(5); g.answer(/climb/i); await g.go(51,52); g.say(g.townNum+"");
} };
