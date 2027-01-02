import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '54-paid', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.noExit.add(12); await g.sit(0.97,60); g.noExit.delete(12); await g.leave(); await g.toTown(21); await g.talk('Berra','evid'); g.say(g.status()); g.say([1,2,3,4].map(i=>{try{return i+JSON.stringify(g.spot(i))}catch{return ''}}).join()); g.say(JSON.stringify(g.town.record.inTownRect));
} };
