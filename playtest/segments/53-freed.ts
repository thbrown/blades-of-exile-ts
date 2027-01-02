import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '52-giants', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; await g.search(25); for (const i of [23,24,25,26]) { const s=g.spot(i); await g.maybe(()=>g.look(s.x,s.y)); } g.say('items '+[...g.party.specItems].join()); await g.goSpot(21); g.quiet=false; const ps=g.town.monsters.filter(m=>/Prisoner/.test(m.getName())); g.say(ps.length+' prisoners'); for (let i=0;i<4;i++) await g.talk('Prisoner','esca'); g.say(g.who(/Pris/)+'|'); 

} };
