import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '155-second', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.leaveFrozen=true; g.wary=0.35; g.patience=6000; g.noExit.add(73); g.noExit.add(72); const at=()=>JSON.stringify(g.at); for (let k=0;k<8&&g.fitness()<0.97;k++) { await g.sit(0.99,40); await g.heal(0.95); await g.cure(); } g.say('rested '+g.status()); await g.sneak(21,15,{near2:1}).catch((e:any)=>g.say('a '+e)); g.say(at()); await g.sneak(13,15,{near2:1}).catch((e:any)=>g.say('b '+e)); g.say('corridor '+at()+g.foes()); if (g.at.x!==13) g.fail('not there '+at()); g.say(g.map(6,3,24,18));
} };
