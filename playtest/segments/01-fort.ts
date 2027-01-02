import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { async run(g: PlayerAgent) {
g.quiet=true;
await g.look(58,4); await g.look(58,7); await g.look(60,13);
await g.go(25,34); await g.go(25,32); await g.loot(6); await g.outfit();
g.lootMin=5; await g.go(1,58,{near:2}).catch(e=>g.say(String(e))); await g.loot(5); g.lootMin=20;
await g.talk('Anaximander','job','surface');
await g.talk('Levy','job','reward','pay','money'); await g.talk('Elisa','job','food','rations');
g.say(g.pack());
} };
