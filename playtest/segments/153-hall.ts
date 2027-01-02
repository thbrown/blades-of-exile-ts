import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '152-wait', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.leaveFrozen=true; g.wary=0.35; g.patience=6000; g.noExit.add(73); g.noExit.add(72); const at=()=>JSON.stringify(g.at); await g.sneak(33,29,{near2:1}); await g.sneak(42,27,{near2:1}); if (g.at.y!==27) g.fail('lost '+at()); await g.sneak(26,19,{near2:1}); if (g.at.y!==19) g.fail('not there '+at()); const al=g.town.monsters.filter(m=>m.isAlive&&/Raks/.test(m.getName())&&(m as any).active===2).length; g.say('alerted '+al+g.status()); if (al||g.stats.fights) g.fail('noticed '+al);
} };
