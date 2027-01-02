import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '108-help', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.noExit.add(25); g.leaveFrozen=true; g.wary=0.35; g.patience=9000; const at=()=>JSON.stringify(g.at); await g.cure(); await g.sneak(52,15,{near2:1}); await g.heal(0.9); const fw=g.party.pcs.findIndex(p=>(p.priestSpells as any)[Spell.FIREWALK-100]||(p.mageSpells as any)[Spell.FIREWALK]); g.say('firewalk '+fw+g.status()); if (fw>=0) await g.cast(fw,Spell.FIREWALK).catch(()=>0);
await g.keys('E1'); g.say(at()+g.status()); for (let k=0;k<4&&g.at.y<16;k++) await g.keys('SE1'); g.say(at()+g.status()); for (let k=0;k<3&&g.at.y<17;k++) await g.keys('S1'); g.say('in '+at()); if (g.at.y<17) g.fail('no way in'); 
await g.heal(0.9); await g.go(55,23); g.answer(/take/i); await g.keys('S1'); if (!g.party.specItems.has(35)) { g.answer(/take/i); await g.go(55,23); await g.keys('S1'); } g.clearAnswers(); if (!g.party.specItems.has(35)) g.fail('no athame'); g.say('athame! '+g.status()+' near '+g.hostiles(14).map(m=>m.getName()).join()); await g.alert(); for (let k=0;k<30;k++) await g.turn(); g.say(g.status());
if (g.party.pcs.reduce((a,p)=>a+p.curSp,0)<60) g.fail('dry');
} };
