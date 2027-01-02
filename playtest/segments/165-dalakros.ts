import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '164-foothills', async run(g: PlayerAgent) {
g.quiet=false; g.strict=true; const at=()=>JSON.stringify(g.at); await g.toTown(107); g.say(g.townNum+at()+g.foes()); const m=g.map(0,0,47,47).split('\n').filter(l=>/[^ #0-9]/.test(l.slice(4))).join('\n'); g.say(m.slice(0,2300)); g.answer(/yes|surrender|give|agree/i); await g.goSpot(3,/yes|surrender|give|agree/i).catch((e:any)=>g.say('spot '+e)); g.say('food '+g.party.food+at()+g.foes()); await g.talk('Dalakros','agree').catch((e:any)=>g.say('talk '+e)); g.say(g.status());
} };
