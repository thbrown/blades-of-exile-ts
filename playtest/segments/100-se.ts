import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '99-library', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.noExit.add(78); g.noExit.add(79); g.leaveFrozen=true; g.wary=0.35; g.patience=9000; g.thrift=5; await g.sneak(35,33,{near2:1}); g.say('there '+g.status()); const sp=g.party.pcs.reduce((a,p)=>a+p.curSp,0); if (sp<Number(170)) g.fail('sp '+sp);
} };
