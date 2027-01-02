import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '17-hoard', async run(g: PlayerAgent) {
g.quiet=true; await g.leave(); await g.toTown(8); 
await g.hail('Ellyn'); await g.ask('spell'); await g.buy('Bless All',5); await g.buy('Flamestrike',5); await g.buy('Major Heal',5); g.bye(); await g.hail('Grove'); await g.ask('weapon'); await g.buy('Steel Broadsword',0); g.bye(); await g.hail('Ehrenfeld'); await g.ask('purchase'); await g.buy('Iron Chain Mail',0); await g.buy('Iron Chain Mail',1); await g.buy('Iron Greathelm',0); await g.buy('Iron Helm',1); await g.buy('Iron Shield',0); g.bye(); await g.outfit();
await g.hail('Isaac'); await g.ask('missile'); for (const i of [0,1]) await g.buy('Cavewood Bow',i); for (const i of [0,2,1]) await g.buy(/^Arrows/,i,2); g.bye(); for (const i of [0,1]) g.equip(i,/Bow/); for (const i of [0,1,2]) g.equip(i,/^Arrows/); await g.outfit();
await g.hail('Starcap'); await g.ask('train'); g.bye(); g.trainAll(); await g.talk('Knight','mission'); g.say(g.pack());
} };
