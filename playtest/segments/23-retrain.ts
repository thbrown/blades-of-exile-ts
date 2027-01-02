import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '22-factory1', async run(g: PlayerAgent) {
g.quiet=true; await g.leave(); await g.toTown(4); await g.identify('Sara').catch(()=>{}); await g.chores({sell:['Grunders','Begbie']}); await g.talk('Jed','heal'); await g.leave(); await g.toTown(129); await g.chores({train:'Voorn'}); await g.leave(); await g.toTown(4); await g.chores({food:['Rippel','food','Cured']}); await g.leave();
} };
