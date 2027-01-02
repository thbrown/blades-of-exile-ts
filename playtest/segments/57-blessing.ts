import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '56-boat', async run(g: PlayerAgent) {
g.quiet=true; await g.go(43,36,{near:1}); await g.go(43,36); await g.keys('E4'); await g.sail(391,400); g.say('boat '+g.party.inBoat+JSON.stringify(g.at)); await g.keys('E3'); if (g.townNum!==41) await g.keys('E1'); g.say(g.townNum+JSON.stringify(g.at)+' boat '+g.party.inBoat); if (g.townNum!==41) g.fail('not in Ghikra'); const s=g.spot(11); g.say('path '+g.path(s)?.length); g.answer(/^(?!Leave)/i); await g.goSpot(11,/yes/i); g.say('blessing '+g.party.pcs.map(p=>(p.mageSpells as any)[Spell.BLESS_MAJOR]).join()); if (!(g.party.pcs[3]!.mageSpells as any)[Spell.BLESS_MAJOR]) g.fail('not learned');
} };
