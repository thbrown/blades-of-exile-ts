import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '73-sharimik', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; await g.leave(); await g.toTown(150); g.say('day '+g.day+g.who(/Foxfire/)); g.quiet=false; await g.talk('Foxfire','myst','arti','paym','purc'); g.say('items '+[...g.party.specItems].join()+' monastery '+g.scen.towns[78]!.canFind+' gold '+g.party.gold); if (!g.party.specItems.has(16)) g.fail('no key'); await g.hail('Alonzo'); await g.ask('purc'); await g.buy('Strong Energy',3,4); await g.buy('Strong Energy',0,4); g.bye(); g.say(g.pack(3)+g.pack(4)+g.party.gold);
} };
