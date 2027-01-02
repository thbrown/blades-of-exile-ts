import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: 'h05', async run(g: PlayerAgent) {
g.quiet=true; await g.hail('Spragins'); await g.ask('spell'); await g.buy('Firestorm',3); await g.buy('Major Haste',3); g.bye(); await g.leave(); await g.toTown(126); await g.hail('Provisioner'); await g.ask('rations'); await g.buy('Crude|Trav|Hearty',0,5); g.bye(); await g.talk('Vok','townsend'); for (const i of [2,3]) if (g.townNum===126) await g.maybe(()=>g.goSpot(i,/yes|board|go|step/i)); g.say('now '+g.townNum); if (g.townNum!==127) g.fail('no boat '+g.townNum);
await g.leave(); await g.toTown(4); g.quiet=false; await g.talk('Bernathy','mission'); g.quiet=true; await g.chores({sell:['Grunders']}); g.say(g.who(/^(?!Guard).*/).slice(0,700)); g.say([48,26,88,93,128,129,131,132,130].map(t=>`${t}:`+g.entrances(t).length).join(' '));
} };
