import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '85-out', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; await g.sneak(24,6,{near2:1}).catch(async()=>{ await g.go(24,7); }); g.say(JSON.stringify(g.at)); g.answer(/yes|row|get/i); await g.go(24,5).catch(e=>g.say(String(e))); g.clearAnswers(); g.say(g.townNum+JSON.stringify(g.at)); if (g.townNum!==16) g.fail('not back in Gale'); g.say(g.status()); await g.chores({id:'Velnas',sell:['Dharas'],train:'Kalen'}); g.say(g.pack());
} };
