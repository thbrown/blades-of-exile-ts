import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '144-cult', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.noExit.add(49); await g.go(39,24); await g.sweep({rest:0.45}); for (let k=0;k<4&&g.fitness()<0.9;k++) { await g.sit(0.95,40); await g.heal(0.8); await g.cure(); } g.say(g.status()+g.foes()+g.party.pcs.map(p=>p.level+':'+p.skillPts).join()); g.answer(/take|yes|onward|open/i); await g.look(34,39).catch(()=>0); if (!g.party.specItems.has(12)) await g.go(34,39).catch(e=>g.say(String(e).slice(0,90))); g.clearAnswers(); g.say('key '+[...g.party.specItems].join()); if (!g.party.specItems.has(12)) g.fail('no key');
} };
