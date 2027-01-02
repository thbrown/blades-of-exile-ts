import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '41-gear', async run(g: PlayerAgent) {
g.quiet=false; await g.drop(/^Cursed/); await g.hail('Ehrenfeld'); await g.ask('purc'); for (const pc of [0,1]) await g.buy('Iron Plate',pc,1); await g.buy('Steel Studded Armor',2,1); await g.buy('Iron Greathelm',2,1); await g.buy('Steel-Toed Boots',3,1); g.bye(); await g.outfit(); await g.sellTo('Grove','sell'); await g.hail('Ellyn'); await g.ask('spel'); g.say(g.shopList()); await g.buy('Mass Sanctuary',5,1); g.bye(); g.say(g.pack());
} };
