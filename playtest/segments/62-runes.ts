import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '61-lower', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.noExit.add(31); await g.goSpot(1).catch(()=>0); await g.look(4,34); await g.goSpot(2); await g.sit(0.985,50); g.say('rested '+g.status()); await g.goSpot(12); g.shun=/Dark Wyrm/; await g.go(48,23); g.number(1,2,5,6,0); await g.goSpot(23); if (!g.scen.towns[54]!.canFind) g.fail('no tunnel'); g.say(g.status()); if (g.fitness()<0.6) g.fail('too worn to leave: '+g.fitness().toFixed(2));
} };
