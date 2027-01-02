import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '189-level2', async run(g: PlayerAgent) {
const { beltTo, beltPlan } = await import('../belts'); g.quiet=true; g.strict=false; const at=()=>JSON.stringify(g.at); g.first=/Demon Golem/; const P=beltPlan(g,(x,y)=>x===32&&y===4); g.say('plan '+P?.length+' via '+P?.filter((_,i)=>i%6===5).map(m=>m.x+','+m.y).join(' ')); g.clearAnswers(); g.answer(/climb|up|yes/i); await beltTo(g,(x,y)=>x===32&&y===4,{run:()=>true,pick:4,heal:0.5}); g.clearAnswers(); g.say('now '+g.townNum+at()+g.status()); if (g.townNum!==60) g.fail('not up '+g.townNum+at()); if (g.party.pcs.some(p=>p.mainStatus!==1)) g.fail('dead');
} };
