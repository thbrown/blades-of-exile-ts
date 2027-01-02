import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '140-report', async run(g: PlayerAgent) {
g.quiet=false; g.strict=true; await g.leave('s'); await g.toTown(40); g.answer(/yes/i); await g.goSpot(2,/yes/i); g.say(g.townNum+JSON.stringify(g.at)+g.foes()); g.say(g.status()); g.say(g.party.pcs.map(p=>p.skillPts).join()); g.say('sp '+[...Array(25).keys()].map(i=>{try{const s=g.spot(i);return i+':'+s.x+','+s.y}catch{return ''}}).filter(Boolean).join(' '));
} };
