import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '121-lords', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.noExit.add(74); g.noExit.add(75); g.leaveFrozen=true; g.patience=9000; const at=()=>JSON.stringify(g.at); await g.begin(); await g.fight(); g.say(at()+g.status()+g.foes()+g.town.monsters.filter(m=>m.isAlive&&/Lord/.test(m.getName())).map(m=>m.curLoc.x+','+m.curLoc.y+' frozen '+(m.status as any)[11]).join(' | ')); if (Math.min(...g.party.pcs.map(p=>p.curHealth/p.maxHealth))<0.2) g.fail('hurt'); await g.heal(0.7);
} };
