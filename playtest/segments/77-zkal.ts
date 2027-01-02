import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '76-skiff', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; await g.leave('s'); g.forbid=(x,y)=>g.outdoors&&Math.abs(x-299)<=1&&Math.abs(y-272)<=1; await g.go(300,262,{near:4}); await g.camp(); await g.camp(); await g.toTown(70); if (g.party.pcs[3]!.curSp<105) g.fail('SP '+g.party.pcs[3]!.curSp);
} };
