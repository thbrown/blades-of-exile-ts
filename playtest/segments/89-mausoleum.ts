import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '88-pit', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.leaveFrozen=true; g.wary=0.35; g.patience=7000; g.noExit.add(77); g.noExit.add(76); await g.brim(0.55,1); g.say(g.status()); await g.sneak(30,20,{avoid:/Wyrm|Spectre/,near2:1}); g.say('false wall '+g.status()); await g.go(30,23); await g.sneak(14,14,{avoid:/Wyrm|Spectre/,near2:1}); g.say('mausoleum '+g.status()); if (g.party.pcs[3]!.curSp+g.party.pcs[4]!.curSp+g.party.pcs[5]!.curSp<20) g.fail('dry');
} };
