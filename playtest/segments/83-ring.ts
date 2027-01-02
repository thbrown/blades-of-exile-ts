import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '82-zkal', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.patience=9000; g.wary=0.35; g.leaveFrozen=true; g.noExit.add(71);
await g.go(30,7); for (const y of [6,5]) { await g.go(30,y+1); for (let n=0;n<40&&g.town.hasField(30,y,14);n++) { const c=g.party.pcs[3]!.curSp>=6?3:4; if (g.party.pcs[c]!.curSp<6) { await g.pauseOnce(); continue; } await g.cast(c,Spell.DISPEL_BARRIER,{x:30,y}); } if (g.town.hasField(30,y,14)) g.fail('barrier holds '+y); }
g.say('through '+g.status()); g.answer(/pull|yes/i); await g.go(31,1); await g.keys('W1'); g.clearAnswers(); g.say('portcullis '+g.ter(35,23)); if (g.ter(35,23)!==109) g.fail('not open');
await g.sneak(34,23,{near2:1}); g.quiet=false; g.want=/Ring/; for (const [x,y] of [[30,21],[34,21],[30,25],[34,25]] as const) { g.answer(/onward|open|yes/i); await g.look(x,y); g.clearAnswers(); } g.say(JSON.stringify(g.hasItem(/Ring of Magery/))+g.pack()); if (!g.hasItem(/Ring of Magery/)) g.fail('no ring'); g.say(g.status());
} };
