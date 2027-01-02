import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '26-portals', async run(g: PlayerAgent) {
g.quiet=true; g.noExit.add(27); const s5=g.spot(5), s2=g.spot(2), s19=g.spot(19); g.answer(/take/i); await g.trek(s5.x,s5.y); g.clearAnswers(); await g.sit(0.85,20); await g.trek(25,30); g.answer(/yes|break|smash|use/i); await g.go(s2.x,s2.y); g.clearAnswers(); g.say(g.out.slice(-3).join('\n')); if (g.town.monsters.some(m=>m.isAlive&&!m.isFriendly)) g.fail('heart beats '+JSON.stringify(g.at)); if (![...g.party.specItems].length||g.party.specItems.size<2) g.say("items "+[...g.party.specItems].join());
await g.goSpot(19,/climb|yes|go/i); await g.leave(); g.say(g.status());
} };
