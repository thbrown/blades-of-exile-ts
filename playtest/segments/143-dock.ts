import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '142-ambush', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; await g.toTown(97); g.noExit.add(97); await g.sweep({rest:0.45}); for (let k=0;k<4&&g.fitness()<0.9;k++) { await g.sit(0.95,40); await g.heal(0.8); } g.say(g.status()+g.foes()+g.party.pcs.map(p=>p.level+':'+p.skillPts).join()); if (/\d/.test(g.foes().replace(/L\d+|\d+h/g,''))&&g.town.monsters.filter(m=>m.isAlive&&!m.isFriendly).length>4) g.fail('left');
} };
