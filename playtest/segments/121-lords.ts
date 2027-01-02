import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '120-brink', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.noExit.add(74); g.noExit.add(75); g.leaveFrozen=true; g.patience=9000; const at=()=>JSON.stringify(g.at); await g.keys('N2').catch(e=>{ throw e; }); g.say(at()+g.status()+g.foes()+' '+g.town.monsters.filter(m=>m.isAlive).map(m=>m.getName()+'@'+m.curLoc.x+','+m.curLoc.y+'h'+m.health).join(' ')); await g.alert(); await g.alert(); g.say(at()+g.status()+g.foes()); await g.heal(0.7); if (Math.min(...g.party.pcs.map(p=>p.curHealth/p.maxHealth))<0.25) g.fail('hurt');
} };
