import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '11-slimepit1', async run(g: PlayerAgent) {
g.quiet=true; await g.leave('n'); g.answer(/attack/i,/attack/i,/attack/i); await g.toTown(22); g.clearAnswers();
await g.sweep({rest:0.5}); await g.maybe(()=>g.goSpot(14,/yes|read/i)); 
const pools:[number,number][]=[[34,22],[46,7],[46,15],[13,2],[11,19]]; const shut=[[17,3],[18,13],[28,19],[38,5],[38,17]];
g.forbid=(x,y)=>g.townNum===23&&(shut.some(([a,b])=>a===x&&b===y)||pools.some(([a,b])=>g.ter(a,b)===255&&Math.abs(a-x)<=3&&Math.abs(b-y)<=3));
g.noExit.add(23); const left=new Set(pools);
for (const [b,st] of [[3,23],[5,26],[4,25],[1,21]] as [number,number][]) {
  if (!left.size) break; g.number(b,0); await g.goSpot(12); g.clearAnswers(); await g.goSpot(st,/climb/i); await g.sweep({rest:0.5,spots:false}); await g.sit(0.9);
  for (const p of [...left]) { if (await g.maybe(()=>g.blast(p[0],p[1]))) left.delete(p); await g.sit(0.6); }
  g.say(`way ${b}: left ${[...left].join(' ')}`); if (left.size) await g.goSpot(st,/climb/i);
}
if (left.size===1 && left.has(pools[4]!)) { g.number(2,0); await g.goSpot(12); g.clearAnswers(); await g.goSpot(22,/climb/i); await g.sit(0.9); await g.go(12,62); g.say('boat '+g.party.inBoat); await g.go(18,20); g.say(g.status()); await g.sweep({rest:0.5,spots:false,only:m=>m.curLoc.y<24&&m.curLoc.x<20&&m.curLoc.x>7}); await g.sit(0.8); if (await g.maybe(()=>g.blast(11,19))) left.clear(); }
g.say(g.status()); if (left.size) g.fail('left '+[...left].join(' '));
} };
