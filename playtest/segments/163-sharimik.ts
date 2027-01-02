import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '162-drakes', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; await g.mount(40); await g.toTown(8); await g.talk('Mayor Knight','miss').catch(()=>0); await g.talk('Quinn','room').catch(()=>0); await g.chores({sell:['Grove'],train:'Starcap',food:['Ginny','food','Iron Rations']}); g.say(g.pack()); g.say(g.party.pcs.map(p=>p.level+':'+p.skillPts+':pr'+p.skill(Skill.PRIEST_SPELLS)+':dex'+p.skill(Skill.DEXTERITY)+':pole'+p.skill(Skill.POLE_WEAPONS)).join()); if (g.party.food<60) g.fail('food '+g.party.food);
} };
