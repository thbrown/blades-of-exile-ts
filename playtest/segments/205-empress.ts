import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '204-blackcrag', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.bail=null; const at=()=>g.townNum+JSON.stringify(g.at); g.noExit.add(34); await g.sit(0.95,30).catch(()=>0); await g.heal(0.95); g.say('rested '+g.status()); await g.goSpot(3).catch((e:any)=>{ if (/killed|lost/.test(String(e))) throw e; g.say('3 '+e); }); for (let k=0;k<8&&g.hostiles(12).length;k++) await g.fight(); await g.heal(0.85); g.say('ambush over '+at()+g.status()+g.foes()); g.quiet=false; await g.talk('Vladimir','requ'); await g.talk('Prazac','dipl'); g.quiet=true; g.say(at()+[...g.party.specItems].join());
} };
