import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '87-gale', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.leaveFrozen=true; g.wary=0.35; await g.talk('Cole','room'); g.answer(/yes/i); await g.go(53,14); g.clearAnswers(); await g.leave(); await g.mount(); g.answer(/leave/i); g.answer(/^yes/i); await g.toTown(76).catch(e=>g.fail('ride '+e)); g.say('pit '+g.status()+JSON.stringify(g.at)+g.foes()+(g.party.pcs[3]!.mageSpells as any)[Spell.UNLOCK]); g.noExit.add(76);
g.rich=true; g.quaff=0.5; await g.sneak(18,42,{near2:1}); g.say(g.status()); g.answer(/climb|down|yes|descend/i); await g.go(18,43); g.clearAnswers(); if (g.townNum!==77) g.fail('not down'); const h=g.hasItem(/Ring of Mag/)!; g.say('ring '+g.party.pcs[h[0]]!.items[h[1]]!.charges+g.status()+g.foes());
} };
