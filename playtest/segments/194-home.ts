import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '193-mind', async run(g: PlayerAgent) {
const { beltTo } = await import('../belts'); g.quiet=true; g.strict=true; const A=g as any; const at=()=>g.townNum+JSON.stringify(g.at); g.first=null; const alive=()=>{ if (g.party.pcs.some(p=>p.mainStatus!==1)) g.fail('dead '+at()); };
g.say('L3 down '+JSON.stringify(g.spot(11))); for (let i=0;i<3;i++) g.answer(/climb|down|yes|descend/i); const s=g.spot(11); await beltTo(g,(x,y)=>x===s.x&&y===s.y,{lava:true}); g.say('at '+at()); if (g.townNum!==33) g.fail('not L2 '+at()); g.say('L2 foes '+g.town.monsters.filter(m=>m.isAlive).length);
g.clearAnswers(); g.answer(/climb|down|yes|descend/i); await beltTo(g,(x,y)=>x===5&&y===6,{run:()=>g.town.monsters.some(m=>m.isAlive),pick:4,heal:0.5}); g.say('at '+at()); if (g.townNum!==32) g.fail('not L1 '+at()); g.say('L1 foes '+g.town.monsters.filter(m=>m.isAlive).length); g.clearAnswers(); await beltTo(g,(x,y)=>x>=59&&y>=31&&y<=33,{}); await g.leave(); g.say('out '+at()); alive();
await A.hand.useSpecItem(7); await g.settle(); g.say('amulet '+at()+g.full.slice(-2).join('/')); g.say(g.status());
} };
