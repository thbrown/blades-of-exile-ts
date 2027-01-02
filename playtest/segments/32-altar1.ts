import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '31-hermit', async run(g: PlayerAgent) {
g.quiet=true; await g.leave(); await g.camp(); await g.toTown(53); await g.go(31,19,{fight:false}); g.answer(/climb/i); await g.go(42,20,{fight:false}); g.clearAnswers(); if (g.townNum!==101) g.fail('caught at '+g.townNum+JSON.stringify(g.at)); g.noExit.add(101); g.say(g.status()); g.say(g.foes()); 
g.quiet=true; g.noExit.add(101); await g.sit(0.97,40); await g.sweep({rest:0.72,skip:/Statue|Demon/}); await g.sit(0.97,40); g.say(g.status()+g.xp()); g.say(g.foes()); await g.search(20);
await g.go(9,9); await g.sit(0.97,40); await g.mana(5,52); await g.go(18,13); const ok1=await g.cast(5,108 as never,{x:25,y:13}); g.say('ritual '+ok1); g.say(g.foes()); g.say(g.who());
} };
