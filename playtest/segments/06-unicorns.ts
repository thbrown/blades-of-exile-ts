import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '05-krizsan', async run(g: PlayerAgent) {
g.quiet=true; await g.leave(); await g.toTown(81); await g.sweep({rest:0.5}); await g.search(8); await g.leave();
await g.toTown(0); await g.identify('Fellows','iden'); await g.sellTo('Jinx'); g.quiet=false; await g.talk('Agrod','unicorn'); g.quiet=true; await g.leave(); await g.home();
} };
