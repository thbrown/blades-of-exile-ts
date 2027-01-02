import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '166-north', async run(g: PlayerAgent) {
g.quiet=false; g.strict=true; const A=g as any; const at=()=>JSON.stringify(g.at); const fl=()=>A.party.partyStatus[1]??0; const fly=async(...k:string[])=>{ if (g.inFight) await g.fight(); await A.hand.useSpecItem(6); await g.settle(); for (const d of k) await g.keys(d); for (let i=0;i<8&&fl()>0;i++) { await A.hand.pause(); await g.settle(); } g.say("landed "+fl()+at()+g.full.slice(-1)); if (g.inFight) await g.fight(); };
await g.dismount().catch(()=>0); await g.go(315,106); await fly('E3'); if (g.at.x!==318) g.fail('flew to '+at()); await g.toTown(106); g.say(g.townNum+at()+g.foes()); for (const w of ['drake','assistance','spire','circles','golem','food']) await g.talk('Zalifar',w).catch((e:any)=>g.say('talk '+e)); g.say('32 found '+A.univ.scenario.towns[32].canFind); g.say(g.pack().length+g.status());
} };
