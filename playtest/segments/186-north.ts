import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '185-basement', async run(g: PlayerAgent) {
const { beltTo, beltPlan } = await import('../belts'); g.quiet=true; g.strict=true; const at=()=>JSON.stringify(g.at); g.noExit.add(108); for (let k=0;k<20&&g.fitness()<0.97&&g.party.food>110;k++) { await g.sit(0.99,15).catch(()=>0); await g.heal(0.9); } g.say('rested '+g.status()); g.noExit.delete(108); await g.go(12,14).catch((e:any)=>g.say('go '+e)); g.say('at '+at()); for (let k=0;k<30&&!g.outdoors;k++) { await g.keys('N1'); } g.say('out '+g.outdoors+at()+g.status()); if (!g.outdoors) g.fail('belts '+at());
} };
