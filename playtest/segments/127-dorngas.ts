import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '126-farport', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; await g.leave(); await g.mount(40); await g.toTown(8); await g.chores({train:'Starcap'}); await g.leave(); await g.mount(40); await g.toTown(156); g.say(g.who());  await g.hail('Fletcher'); await g.ask('miss'); g.say('bolts '+await g.buy('Iron Bolts',2,1)+' '+await g.buy('Iron Bolts',0,4)); g.bye(); { const k=g.party.pcs[2]!.items.findIndex(i=>i.variety&&/Iron Bolts/.test(i.fullName)); if (!g.party.pcs[2]!.equip[k]) g.hand.toggleEquip(2,k); } await g.talk('Innkeeper','room').catch(()=>0); g.say(g.status()+g.pack().slice(0,900));
} };
