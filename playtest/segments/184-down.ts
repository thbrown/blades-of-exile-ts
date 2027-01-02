import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '183-west', async run(g: PlayerAgent) {
const { beltTo, beltPlan } = await import('../belts'); g.quiet=true; g.strict=false; const at=()=>JSON.stringify(g.at); g.first=/Demon Golem/; g.noExit.delete(33); const P=beltPlan(g,(x,y)=>x===5&&y===6); g.say('plan '+P?.length); await beltTo(g,(x,y)=>Math.abs(x-5)<=1&&Math.abs(y-7)<=1&&!(x===5&&y===6),{}); g.say('by the stairs '+at()); if (g.party.pcs.some(p=>p.mainStatus!==1)) g.fail('dead'); g.clearAnswers(); g.answer(/climb|down|yes|descend/i); await g.go(5,6).catch((e:any)=>g.say('go '+e)); g.clearAnswers(); g.say('now '+g.townNum+at()+g.status()+g.full.slice(-3).join('/')); if (g.townNum!==32) g.fail('not down');
} };
