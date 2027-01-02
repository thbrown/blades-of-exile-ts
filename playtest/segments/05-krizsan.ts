import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '04-bandits', async run(g: PlayerAgent) {
g.quiet=true; await g.leave(); await g.toTown(21); await g.talk('Elisa','rations'); await g.leave('n'); await g.toTown(0); await g.talk('Arbuckle','mission');
await g.sweep({skip:/Guardian/,rest:0.4}); await g.sellTo('Jinx'); await g.talk('Herron','food'); await g.hail('Herron'); await g.ask('food'); await g.buy('Crude Rations',0,4); g.bye();
} };
