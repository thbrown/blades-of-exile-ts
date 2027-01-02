import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '34-altar2', async run(g: PlayerAgent) {
g.quiet=true; g.answer(/climb/i); await g.go(4,9); g.clearAnswers(); g.noExit.add(53); await g.alert(); await g.sit(0.95,40); await g.sweep({rest:0.6,spots:false,locked:false}); g.say(g.foes()); await g.sit(0.8,30); await g.leave('w'); 
} };
