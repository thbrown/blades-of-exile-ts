import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '30-report2', async run(g: PlayerAgent) {
g.quiet=true; await g.leave('n'); await g.toTown(138); await g.chores({id:'Ivanova',sell:['Ivanova','Weaponsmith'],train:'Londo',food:['Provisioner','rations','Crude']}); await g.leave(); await g.toTown(100); g.quiet=false; await g.talk('Hermit','trog'); if (!g.party.pcs[5]!.priestSpells[8]) g.fail('no ritual'); g.say(g.status()); g.say(g.xp());
} };
