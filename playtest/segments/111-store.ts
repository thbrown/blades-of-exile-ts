import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '110-temple', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.noExit.add(25); g.leaveFrozen=true; g.wary=0.35; g.patience=9000; const at=()=>JSON.stringify(g.at); await g.go(54,17); await g.keys('N1'); if (g.at.y!==16) await g.keys('N1'); await g.keys('NW1'); if (g.at.y!==15) await g.keys('NW1'); g.say(at()); await g.keys('W1'); g.say(at()); await g.heal(0.85); await g.sneak(5,12,{near2:1}); g.say('store '+g.status()); if (g.party.pcs.reduce((a,p)=>a+p.curSp,0)<100) g.fail('dry');
} };
