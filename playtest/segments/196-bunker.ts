import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '195-reward', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; const at=()=>g.townNum+JSON.stringify(g.at); await g.goSpot(1).catch((e:any)=>g.say('an '+e)); g.quiet=false; await g.talk('Johnson','sand'); g.quiet=true; for (let k=0;k<3&&g.party.food<160;k++) await g.talk('Elisa','rations').catch(()=>0); await g.leave('s'); await g.toTown(42); g.say('in '+at()); await g.goSpot(5); g.quiet=false; for (const w of ['weap','vahn']) await g.talk('Ostoth',w); g.quiet=true; g.say(g.status()); 
} };
