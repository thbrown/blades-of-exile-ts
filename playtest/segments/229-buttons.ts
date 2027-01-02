import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '228-factory', async run(g: PlayerAgent) {
const { beltTo } = await import('../belts'); const A=g as any; g.quiet=true; g.strict=true; g.noExit.add(63); const at=()=>g.townNum+JSON.stringify(g.at); for (let k=0;k<70&&g.party.pcs.slice(3).some(p=>p.curSp<p.maxSp*0.9);k++) { await A.hand.wait(); await A.settle(); } await g.heal(0.95); for (let k=0;k<12;k++) { await A.hand.wait(); await A.settle(); } g.say('rested '+g.status());
const press=async(x:number,y:number,tx:number,ty:number,want:number)=>{ g.clearAnswers(); g.answer(/press|push|yes/i); await beltTo(g,(a,b)=>a===x&&b===y,{}); for (let k=0;k<6&&g.ter(tx,ty)!==want;k++) { g.answer(/press|push|yes/i); await beltTo(g,(a,b)=>(a!==x||b!==y)&&Math.abs(a-x)<=1&&Math.abs(b-y)<=1,{}); await beltTo(g,(a,b)=>a===x&&b===y,{}); } g.clearAnswers(); g.say('button '+x+','+y+' > '+tx+','+ty+' is '+g.ter(tx,ty)+at()); if (g.ter(tx,ty)!==want) g.fail('button '+x+','+y); };
await press(21,39,30,44,248); await press(36,41,30,44,250); await press(38,46,36,28,141); g.say('three '+at()+g.status());
} };
