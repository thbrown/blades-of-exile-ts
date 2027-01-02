import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '60-giants', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.noExit.add(30); g.noExit.add(31); await g.goSpot(14,/climb/i); g.clearAnswers(); if (g.townNum!==31) g.fail('not down');
const up=async()=>{ if (g.fitness()>0.75) return; await g.goSpot(15,/climb/i); g.clearAnswers(); if (g.townNum!==30) g.fail('not up'); await g.sit(0.95,40); await g.goSpot(14,/climb/i); g.clearAnswers(); };
await g.sweep({rest:0.65,skip:/Dark Wyrm|Black Shade|Slug/,recover:up}); g.say(g.foes()+' | '+g.stats.fights+' fights'); g.say(g.who()); g.say(g.status());
} };
