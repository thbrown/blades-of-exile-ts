import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '99-library', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.noExit.add(78); g.noExit.add(79); g.leaveFrozen=true; g.wary=0.35; g.patience=9000; g.say('cavern '+g.townPath({x:20,y:44},{})?.length); await g.sneak(20,44,{near2:1}); g.say(g.status()); for (let k=0;k<6&&g.fitness()<0.92;k++) { await g.sit(0.95,40); await g.heal(0.8); await g.cure(); } g.say(g.status()+g.foes()); if (g.fitness()<0.85) g.fail('unrested');
} };
