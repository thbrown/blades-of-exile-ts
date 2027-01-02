import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '76-mutants', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.noExit.add(76); await g.cure(); await g.sit(0.97,60); g.say(g.status()); g.answer(/climb|down|yes|descend/i); await g.sneak(18,43); g.clearAnswers(); if (g.townNum!==77) g.fail('not down'); g.say(g.status()+g.foes());
} };
