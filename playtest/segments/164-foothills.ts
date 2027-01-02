import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '163-sharimik', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; const A=g as any; const at=()=>JSON.stringify(g.at); const fl=()=>A.party.partyStatus[1]??0; const fly=async(...k:string[])=>{ if (g.inFight) await g.fight(); await A.hand.useSpecItem(6); await g.settle(); g.say('fly '+fl()+at()); for (const d of k) await g.keys(d); for (let i=0;i<8&&fl()>0;i++) { await A.hand.pause(); await g.settle(); } g.say('landed '+fl()+at()+g.full.slice(-2).join('/')); if (g.inFight) await g.fight(); };
await g.leave(); g.answer(/^yes/i); await g.mount(40).catch((e:any)=>g.say('mount '+e)); await g.go(274,149); await g.dismount(); await g.go(274,149); if (g.fitness()<0.9) await g.camp(); await g.go(274,149);
await fly('N3'); if (g.at.y!==146) g.fail('flew to '+at()); await g.go(272,140); await fly('W4','SW1'); if (g.at.x!==267) g.fail('flew to '+at()); if (g.party.pcs.some(p=>p.mainStatus!==1)) g.fail('dead'); await g.heal(0.95); g.say('by the aerie '+at()+g.status());
} };
