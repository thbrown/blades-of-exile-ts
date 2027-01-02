import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '201-crystal', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; const at=()=>g.townNum+JSON.stringify(g.at); await g.mount(40); if (g.party.food<100) { await g.toTown(8); await g.chores({sell:['Grove'],train:'Starcap',food:['Ginny','food','Iron Rations']}); await g.leave(); await g.mount(40).catch(()=>0); } for (let i=0;i<4;i++) g.answer(/^yes|attack/i); await g.toTown(12); g.clearAnswers(); await g.talk('Winterhouse','room').catch((e:any)=>g.say('inn '+e)); g.quiet=false; await g.talk('Kendra','guil'); await g.talk('Geoffrey','perm'); g.quiet=true; g.say(at()+g.status());
} };
