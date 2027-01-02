import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '128-remote', async run(g: PlayerAgent) {
g.quiet=true; g.want=/Piece of Paper/; g.strict=true; await g.sweep({rest:0.6,locked:false}); g.say(g.foes()); g.noExit.add(72);
await g.go(32,1); await g.keys('S13'); g.say('past mushrooms '+JSON.stringify(g.at)); if (g.at.y!==14) g.fail('shut');
await g.go(3,17); const K='S1 N15 NW1 E7 NE1 S3 SW1 E1 W4 S1 NW1 SE1 S1 E3 S1 NE1 SW3 S1 W2 E4 S1 NE1 SW1 S1 W3 S1 NW1 SE2 S1 E5 SE1 N16'; await g.keys(K); g.say('crate '+g.town.hasField(13,2,16 as never)+JSON.stringify(g.at)); await g.look(13,2); 
for (let pc=0;pc<6;pc++) for (let i=23;i>=0;i--) { const it=g.party.pcs[pc]!.items[i]; if (it?.variety && /Piece of Paper/.test(it.fullName)) await g.useItem(pc,i); } await g.go(8,17); await g.keys('S1'); await g.go(8,24); await g.keys('S3 E2 S2 E1 S2 W4 N2'); g.say('tiles '+JSON.stringify(g.at)); if (g.at.x!==18) g.fail('tiles'); await g.go(32,39); await g.keys('S1'); g.say('brazier '+g.ter(38,44)); await g.go(42,28); await g.look(43,27); await g.go(42,19); g.say('hall '+JSON.stringify(g.at)); await g.sit(0.95,30); await g.goSpot(0).catch(()=>0); g.answer(/climb|down|yes|descend/i); await g.go(23,23); g.say(g.townNum+JSON.stringify(g.at)+g.foes());
} };
