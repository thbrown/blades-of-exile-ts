import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '199-erika', async run(g: PlayerAgent) {
g.quiet=false; g.strict=true; const at=()=>g.townNum+JSON.stringify(g.at); await g.talk('Erika','amul'); await g.goSpot(2).catch((e:any)=>g.say('a '+e)); g.say('spec '+[...g.party.specItems].join()); g.answer(/^yes/i); await g.talk('Erika','acti'); g.clearAnswers(); g.say('spec '+[...g.party.specItems].join()+at()); 
} };
