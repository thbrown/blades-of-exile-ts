import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '14-slimes-done', async run(g: PlayerAgent) {
g.quiet=true; await g.leave('s'); await g.toTown(40); await g.goSpot(2,/yes|enter|step|go|use|approach/i); if (g.townNum!==24) g.fail('no portal '+g.townNum);
g.say(g.who(/^(?!Guard).*/).slice(0,900));
await g.maybe(()=>g.goSpot(4,/give/i)); await g.maybe(()=>g.goSpot(17,1)); for (const i of [2,3]) await g.maybe(()=>g.goSpot(i,/take|yes|get/i)); await g.sit(0.9,10);
g.quiet=false; await g.maybe(()=>g.talk('Solberg','reward')); await g.maybe(()=>g.talk(31,'earn','reward')); g.quiet=true; await g.maybe(()=>g.sellTo('Brantford'));
g.say(g.party.pcs.map(p=>p.skills[2]).join(',')+' M '+g.party.pcs[3]!.mageSpells.map((v,i)=>v?i:0).filter(i=>i>23).join(',')+' P '+g.party.pcs[5]!.priestSpells.map((v,i)=>v?i:0).filter(i=>i>18).join(','));
await g.goSpot(11,/yes|enter|step|go|use|approach/i); g.say(g.status());
} };
