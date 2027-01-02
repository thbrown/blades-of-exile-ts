import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '187-spire4', async run(g: PlayerAgent) {
const { beltTo } = await import('../belts'); g.quiet=true; g.strict=true; const at=()=>JSON.stringify(g.at); g.noExit.delete(167); await g.leave(); await g.toTown(108); await beltTo(g,(x,y)=>x>=23&&x<=25&&y>=25&&y<=28,{}); g.noExit.add(108); for (let k=0;k<20&&g.fitness()<0.97&&g.party.food>90;k++) { await g.sit(0.99,15).catch(()=>0); await g.heal(0.9); } g.say('rested '+at()+g.status()); if (g.fitness()<0.9) g.fail('tired');
} };
