import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '65-map', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; await g.leave(); await g.toTown(154); g.say(g.who(/Foxfire/)+' day '+g.day); await g.hail('Mrrrr'); await g.ask('train'); g.train(0,[[Skill.MAGE_LORE,7]]); g.trainAll(0); g.bye(); g.say('lore '+g.party.pcs.reduce((a,p)=>a+p.skills[Skill.MAGE_LORE]!,0)); await g.maybe(()=>g.talk('Foxfire','paym','purc'));
} };
