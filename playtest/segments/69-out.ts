import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '67-remote', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; await g.leave(); await g.mount(); await g.toTown(126); g.say(g.status()); await g.talk('Vok','townsend'); for (const i of [2,3]) if (g.townNum===126) await g.maybe(()=>g.goSpot(i,/yes|board|go|step/i)); g.say('now '+g.townNum+' day '+g.day); if (g.townNum!==127) g.fail('no boat'); await g.leave(); await g.toTown(4); g.say(g.who(/Judith/)+' day '+g.day+' '+g.status());
} };
