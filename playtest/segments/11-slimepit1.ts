import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '10-home', async run(g: PlayerAgent) {
g.quiet=true; await g.leave('n'); await g.toTown(125); g.ignore=/Ghost/; await g.sweep({rest:0.45}); await g.search(8); await g.leave(); 
g.answer(/attack/i,/attack/i,/attack/i); await g.toTown(22); g.clearAnswers(); await g.sweep({rest:0.5}); await g.search(8); g.say(g.treasure()); await g.leave();  g.clearAnswers(); await g.toTown(0); await g.identify('Fellows','iden'); await g.sellTo('Jinx'); await g.hail('Herron'); await g.ask('food'); await g.buy('Crude Rations',0,6); g.bye(); await g.leave(); await g.home();
} };
