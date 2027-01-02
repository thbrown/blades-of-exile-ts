import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '143-dock', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; const at=()=>JSON.stringify(g.at)+(g.outdoors?'out':'t'+g.townNum)+' boat '+g.party.inBoat; await g.go(20,26); await g.step('E'); for (let k=0;k<12&&!g.outdoors;k++) await g.step('S'); await g.sail(367,311); g.say(at()); await g.step('W'); g.say(at()+g.foes()); if (g.townNum!==49) g.fail('not in'); g.say(g.status());
} };
