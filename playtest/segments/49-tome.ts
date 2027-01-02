import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '48-scroll', async run(g: PlayerAgent) {
g.quiet=true; await g.toTown(8); await g.sweep({only:m=>/Trog/.test(m.getName()),rest:0.3}); await g.cure(); g.quiet=false; await g.talk('Knight','miss'); await g.go(g.spot(16).x,g.spot(16).y); g.say(JSON.stringify(g.at)+JSON.stringify(g.spot(17))); await g.go(0x34,0x33); await g.goSpot(17,/yes|read/i); g.quiet=true; await g.chores({id:'Spragins',sell:['Grove'],train:'Starcap',food:['Ginny','food','Iron Rations'],keep:0});
} };
