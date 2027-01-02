import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '99-library', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.noExit.add(78); g.noExit.add(79); const rest=async()=>{ await g.go(10,19); for (let k=0;k<4&&g.fitness()<0.9;k++) { await g.sit(0.95,40); await g.heal(0.8); await g.cure(); } }; const n=()=>g.town.monsters.filter(m=>m.isAlive&&!m.isFriendly).length; const n0=n();
g.say(g.town.monsters.filter(m=>m.isAlive).map(m=>m.getName()[0]+m.curLoc.x+','+m.curLoc.y+((m as any).active===2?'!':'')).join(' ')); await g.sweep({only:m=>/Monk|Basil|Gorgon/.test(m.getName()),rest:0.55,recover:rest,max:5}); await rest(); g.say(n0+' -> '+n()+' '+g.status()+g.day); if (n0-n()<12) g.fail('only '+(n0-n()));
} };
