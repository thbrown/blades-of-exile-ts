import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '205-empress', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; const at=()=>g.townNum+JSON.stringify(g.at); g.noExit.delete(34); for (let i=0;i<5;i++) g.answer(/^yes|attack/i); await g.leave(); g.say('out '+at()); await g.mount(60).catch((e:any)=>g.say('m '+e)); await g.toTown(21); g.clearAnswers(); g.say('fort '+at()+' day '+g.day); await g.goSpot(1); g.say('spec '+[...g.party.specItems].join()+' day '+g.day); await g.chores({id:'Habecker',train:'Yanmitho'}); await g.talk('Elisa','rations').catch(()=>0); await g.leave('n'); g.say(at()+g.status()+g.party.pcs.map(p=>p.skillPts).join());
} };
