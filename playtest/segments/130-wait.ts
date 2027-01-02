import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '129-lair', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.noExit.add(73); g.noExit.add(72); const R=()=>g.town.monsters.filter(m=>m.isAlive&&/Raks/.test(m.getName())); for (let k=0;k<300&&Math.max(...R().map(m=>m.health))>126;k++) await g.wait(); await g.sit(0.97,30); g.say(g.status()+g.foes());
} };
