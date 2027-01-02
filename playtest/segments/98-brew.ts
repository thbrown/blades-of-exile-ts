import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '97-monastery', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.noExit.add(78); g.noExit.add(79); await g.brim(0.6,0,[3,4]); await g.heal(0.7); g.say(g.status()); g.leaveFrozen=true; g.wary=0.35; g.patience=9000; g.quaff=0.3; await g.sneak(10,19,{near2:1}); g.quiet=false; await g.look(10,20); g.say('recipe '+g.party.alchemy[16]+g.status()); if (!g.party.alchemy[16]) g.fail('no recipe');
} };
