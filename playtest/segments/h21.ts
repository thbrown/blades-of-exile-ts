import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '44-kill', async run(g: PlayerAgent) {
g.quiet=true; if (!g.outdoors) await g.leave(); const f0=g.stats.fights; await g.hunt(()=>g.stats.fights-f0>=5,{legs:90,food:30,radius:25}); await g.toTown(8); await g.chores({id:'Spragins',sell:['Grove'],train:'Starcap',food:['Ginny','food','Iron Rations'],keep:0});
} };
