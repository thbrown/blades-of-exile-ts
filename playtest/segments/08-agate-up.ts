import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '07-agate', async run(g: PlayerAgent) {
g.quiet=true; await g.lookAll([33,1],[35,1],[46,4],[46,8],[18,1]); await g.goSpot(14,/yes|climb|ascend|up/i); g.say(g.status()); g.noExit.add(90); await g.sweep({rest:0.4, spots:false}); await g.search(8,{spots:false}); g.say(g.status()); await g.leave(); g.say(g.status()); await g.toTown(0); await g.identify('Fellows','iden'); await g.sellTo('Jinx'); await g.leave(); await g.home(); g.say(g.pack());
} };
