import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '161-out', async run(g: PlayerAgent) {
g.quiet=true; g.strict=false; g.noExit.add(72); const at=()=>JSON.stringify(g.at); for (let k=0;k<8&&g.party.food>9;k++) await g.sit(0.99,1); g.say('food '+g.party.food+g.status()); await g.heal(0.9); g.answer(/climb|down|yes|descend/i); await g.go(20,18,{spots:true} as any).catch((e:any)=>g.say('st '+e)); g.clearAnswers(); if (g.townNum!==73) g.fail('no stairs '+at()); g.noExit.delete(73); await g.heal(0.9);
const me=g.party.pcs.findIndex((p,i)=>i>2&&p.curSp>0); void me; await g.sneak(29,8,{near2:1}).catch((e:any)=>g.say('n '+e)); g.say('edge '+at()+g.inFight);
const n=g.full.length; for (const d of ['S1','E1','E1','SE1']) { if (g.inFight) break; if (d==='SE1') await g.heal(0.8); await g.keys(d).catch((e:any)=>g.say(d+' '+e)); g.say(d+at()+g.party.pcs.map(p=>p.curHealth).join()); } g.say(g.full.slice(n).join('/').slice(0,300));
for (const d of ['E3','NE3','NE1','E3','N2','E6']) { if (g.inFight||(g as any).outdoors) break; await g.keys(d).catch((e:any)=>g.say(d+' '+String(e).slice(0,80))); g.say(d+at()+' ter '+g.ter(g.at.x+1,g.at.y-1)+g.party.pcs.map(p=>p.curHealth).join()); }
g.say('out '+(g as any).outdoors+at()+' fight '+g.inFight); if (g.party.pcs.some(p=>p.mainStatus!==1)) g.fail('dead '+g.party.pcs.map(p=>p.curHealth).join()); if (!(g as any).outdoors) g.fail('not out '+at()+g.party.pcs.map(p=>p.curHealth).join());
} };
