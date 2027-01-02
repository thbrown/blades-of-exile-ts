import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '89-rest', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.leaveFrozen=true; g.wary=0.35; g.patience=7000; g.noExit.add(77); g.noExit.add(76); g.answer(/climb|yes/i); await g.go(5,46); g.clearAnswers(); if (g.townNum!==76) g.fail('no up'); g.answer(/climb|yes/i); await g.go(18,43); g.clearAnswers(); if (g.townNum!==77) g.fail('no down'); g.full.push('Your light is drained'); await g.sneak(30,20,{avoid:/Wyrm|Spectre/,near2:1}); g.say('false wall '+g.status()); await g.go(30,23); await g.sneak(14,14,{avoid:/Wyrm|Spectre/,near2:1}); g.say('mausoleum '+g.status()); if (g.party.pcs[3]!.curSp+g.party.pcs[4]!.curSp+g.party.pcs[5]!.curSp<30) g.fail('dry');
} };
