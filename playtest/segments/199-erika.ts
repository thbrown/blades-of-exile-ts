import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '198-murders', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; const at=()=>g.townNum+JSON.stringify(g.at); for (let i=0;i<4;i++) g.answer(/yes|enter|onward|climb|go|squeeze|crawl|ok/i); await g.leave(); g.clearAnswers(); await g.toTown(43); g.quiet=false; await g.talk('Flanagan','find'); g.quiet=true; await g.talk('Flanagan','room').catch(()=>0); await g.leave(); if (g.fitness()<0.9) await g.camp(); g.answer(/yes|enter|cross|ok/i); await g.toTown(47); g.clearAnswers(); g.say('erika '+at()+g.foes()+g.status());
} };
