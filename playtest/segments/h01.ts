import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '18-sharimik', async run(g: PlayerAgent) {
g.quiet=true; if (!g.outdoors) await g.leave(); const f0=g.stats.fights; await g.hunt(()=>g.stats.fights-f0>=6,{legs:90,food:30,radius:30}); await g.toTown(8); await g.chores({id:'Spragins',sell:['Grove'],train:'Starcap',food:['Ginny','food','Crude|Meal|Sand']});
} };
