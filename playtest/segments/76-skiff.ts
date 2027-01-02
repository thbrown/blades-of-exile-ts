import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '75-gale', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.forbid=(x,y)=>g.townNum===16&&x===22&&y===46; await g.hail('Zachariah'); await g.ask('spel'); await g.buy('Revive',5,1); await g.buy('Heal All',5,1); g.bye(); await g.chores({id:'Velnas',sell:['Dharas'],train:'Kalen'}); await g.talk(338,'skif','wort','purc'); g.say('gold '+g.party.gold); await g.go(36,55); g.answer(/yes/i); await g.keys('S1'); g.say(g.townNum+JSON.stringify(g.at)); if (g.townNum!==164) g.fail('no skiff'); 
} };
