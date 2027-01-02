import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '160-halberd', async run(g: PlayerAgent) {
g.quiet=true; g.strict=false; g.leaveFrozen=true; g.wary=0.35; g.patience=6000; g.noExit.add(73); g.noExit.add(72); const at=()=>JSON.stringify(g.at); await g.heal(0.9);
await g.sneak(13,15,{near2:1}); await g.sneak(21,15,{near2:1}); await g.sneak(26,19,{near2:1}); g.say('hall '+at()+g.status()); await g.sneak(42,27,{near2:1}); await g.sneak(33,29,{near2:1}); g.say('lib '+at()+g.status()); await g.sneak(18,36,{near2:1}); if (g.party.pcs.some(p=>p.mainStatus!==1)) g.fail('dead'); if (g.at.y<34) g.fail('lost '+at()); g.noExit.delete(73); g.answer(/climb|up|yes|ascend/i); await g.go(19,37,{spots:true} as any).catch((e:any)=>g.say('st '+e)); g.say(g.townNum+at()+g.status()); if (g.townNum===73) g.fail('still in '+at());
} };
