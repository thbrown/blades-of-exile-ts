import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '90-mausoleum', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.leaveFrozen=true; g.wary=0.35; g.patience=8000; g.noExit.add(77); g.noExit.add(76); g.full.push('Your light is drained');
const ter0=g.ter(14,15); for (let k=0;k<120&&g.ter(14,15)===ter0;k++) { const c=[3,4].find(i=>g.party.pcs[i]!.curSp>=3); if (c===undefined) { await g.mana(3,Math.min(30,g.party.pcs[3]!.curSp+8),40); continue; } await g.cast(c,Spell.UNLOCK,{x:14,y:15}); } g.say('door '+g.ter(14,15)); if (g.ter(14,15)===ter0) g.fail('locked'); await g.go(14,18); await g.cure(); for (let k=0;k<5&&g.fitness()<0.85;k++) { await g.sit(0.9,20); await g.heal(0.8); await g.cure(); } g.say('inside '+g.status()+g.day); if (g.fitness()<0.7) g.fail('not rested '+g.fitness());
g.leaveFrozen=false; g.wary=0; await g.go(14,26); g.say('rune '+g.ter(15,17)); await g.sweep({only:m=>/Spectre/.test(m.getName()),rest:0.3,locked:true}); await g.cure(); await g.heal(0.8); g.say(g.status()+g.foes());
} };
