import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '47-elhioc', async run(g: PlayerAgent) {
g.shun=/Drake/; await g.maybe(()=>g.goSpot(11)); g.answer(/climb|yes/i); await g.go(48,50); g.clearAnswers(); g.say(g.townNum+JSON.stringify(g.at)); g.noExit.add(28); await g.sit(0.9,60); g.say(g.foes()+' hostile near '+g.hostiles(20).length); await g.leave(); g.say(g.status());
} };
