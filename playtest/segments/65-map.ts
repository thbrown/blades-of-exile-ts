import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '64-horses', async run(g: PlayerAgent) {
g.quiet=true; await g.talk('Masok','halb','scro','purc'); g.say('gold '+g.party.gold); g.say(JSON.stringify(g.hasItem(/Map|Paper|Scroll/))); 
} };
