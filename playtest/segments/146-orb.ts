import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '145-key', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.noExit.add(49); const at=()=>JSON.stringify(g.at); const LO={locked:true,spots:true} as any; const go=async(x:number,y:number,near=0)=>{ await g.go(x,y,{...LO,near}); }; await g.sweep({only:m=>Math.hypot(m.curLoc.x-g.at.x,m.curLoc.y-g.at.y)<8,rest:0.3}); for (let k=0;k<4&&g.fitness()<0.9;k++) { await g.sit(0.95,40); await g.heal(0.8); await g.cure(); }
for (const id of [1,2,3]) { const s=g.spot(id); await go(s.x,s.y,1); g.answer(/touch/i); await g.look(s.x,s.y); g.clearAnswers(); g.say('fountain '+id+' '+at()+g.status()); const w=g.spot(id+13); await go(w.x,w.y); g.say('ward '+at()); } g.say(g.status());
for (const id of [5,7,6]) { const s=g.spot(id); await go(s.x,s.y,1).catch(e=>g.say(String(e).slice(0,100))); g.answer(/take|yes/i); await g.look(s.x,s.y); g.clearAnswers(); g.say('vault '+id+' '+[...g.party.specItems].join()); } if (!g.party.specItems.has(6)) g.fail('no orb');
} };
