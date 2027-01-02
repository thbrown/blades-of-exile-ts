import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '08-agate-up', async run(g: PlayerAgent) {
g.quiet=true; await g.leave('n'); await g.toTown(90); await g.maybe(()=>g.go(16,10)); 
g.forbid=(x,y)=>g.townNum===46&&x>=14&&x<=31&&y>=34&&y<=47;
await g.sweep({rest:0.55, skip:/Jordan/, locked:true}); await g.sit(0.95); await g.sweep({rest:0.3, locked:true});
g.say(g.status()); await g.look(12,42); await g.search(8);
} };
