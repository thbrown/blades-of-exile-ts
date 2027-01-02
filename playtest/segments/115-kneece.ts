import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '114-shield', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; await g.leave('n'); await g.mount(40); await g.toTown(126); await g.talk('Orselena','room').catch(()=>0); g.say(g.status()); await g.talk('Vok','townsend'); for (const i of [2,3]) if (g.townNum===126) await g.maybe(()=>g.goSpot(i,/yes|board|go|step/i)); g.say(g.townNum+' '+g.day); if (g.townNum!==127) g.fail('no ferry'); await g.leave(); g.say(JSON.stringify(g.at)+JSON.stringify(g.entrances(131))+g.path(g.entrances(131)[0]!,{})?.length);
await g.toTown(131); g.say(g.status()); await g.talk('Olga','tick'); await g.go(24,42); g.answer(/yes|board|take/i); await g.keys('S1'); g.clearAnswers(); if (g.townNum!==135) g.fail('no skiff '+g.townNum); g.say(g.status()+JSON.stringify(g.at));
} };
