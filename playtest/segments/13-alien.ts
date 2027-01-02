import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '12-pools', async run(g: PlayerAgent) {
g.quiet=true; g.noExit.add(23); await g.sit(0.95,80); await g.sweep({rest:0.3, only:m=>/Alien/.test(m.getName())}); g.say(g.status()); if (g.town.monsters.some(m=>m.isAlive&&/Alien/.test(m.getName()))) g.fail('slime lives');
await g.sit(0.7); await g.goSpot(11); await g.loot(6); const b=g.party.boats.find(b=>b.exists&&b.whichTown===23&&b.loc.x!==12)??g.party.boats.find(b=>b.whichTown===23)!; g.say('boat '+JSON.stringify(b.loc)); 
for (const sp of [21,22,23,25,26]) { const s=g.spot(sp); g.say(`${sp}: ${g.path(s)?.length}`);} 
} };
