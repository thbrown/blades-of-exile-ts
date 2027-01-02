import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '49-tome', async run(g: PlayerAgent) {
g.quiet=true; await g.hail('Ellyn'); await g.ask('heal'); g.say(g.shopList()); await g.buy('Cure Dumbfounding',5,1); await g.buy('Cure Dumbfounding',4,1); g.bye(); await g.leave(); await g.toTown(12); g.quiet=false; await g.talk('Bruskrud','miss'); g.say(JSON.stringify(g.entrances(30))+JSON.stringify(g.entrances(54))+JSON.stringify(g.entrances(103))); g.say(g.party.pcs.map(p=>p.status[Status.DUMB]).join());
} };
