import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '188-back', async run(g: PlayerAgent) {
const { beltTo } = await import('../belts'); g.quiet=true; g.strict=false; const at=()=>JSON.stringify(g.at); g.first=/Demon Golem/; g.noExit.delete(108); g.clearAnswers(); g.answer(/climb|up|yes|ascend/i); await g.go(24,30).catch((e:any)=>g.say('go '+e)); g.say('L1 '+g.townNum+at()); if (g.townNum!==32) g.fail('not up '+at()); g.clearAnswers(); g.answer(/climb|up|yes/i); await beltTo(g,(x,y)=>x===2&&y===2,{run:()=>true,pick:4,heal:0.5}); g.clearAnswers(); g.say('now '+g.townNum+at()+g.status()); if (g.townNum!==33) g.fail('not up '+g.townNum+at()); if (g.party.pcs.some(p=>p.mainStatus!==1)) g.fail('dead');
} };
