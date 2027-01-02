import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '214-rest', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.noExit.add(36); g.noExit.add(35); const at=()=>g.townNum+JSON.stringify(g.at); await g.go(50,57); for (let k=0;k<14&&(g.fitness()<0.97||g.hostiles(9).length);k++) { if (g.hostiles(9).length) await g.fight(); await g.heal(0.9); await g.sit(0.99,10).catch(()=>0); if (g.party.food<100) break; } if (Math.abs(g.at.x-50)>1||Math.abs(g.at.y-57)>1) await g.go(50,57); g.say('dock '+at()+g.status()); if (g.fitness()<0.9) g.fail('tired');
} };
