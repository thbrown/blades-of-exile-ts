import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '102-free', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; const at=()=>JSON.stringify(g.at); g.forbid=(x,y)=>g.outdoors&&(x===331&&y===463); await g.camp(3); await g.cure(); g.say(g.status()); await g.go(318,464); await g.keys('W2 NW1 SW2 NW2 SW1 W2'); g.say('stones '+at()); if (g.at.x>309) g.fail('stones'); g.answer(/yes|pay|take/i); await g.go(301,453); g.say(at()); await g.go(301,451).catch(()=>0); g.say(at()); await g.keys('S1').catch(()=>0); g.clearAnswers(); g.say(at());
} };
