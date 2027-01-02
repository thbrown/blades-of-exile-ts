import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '122-freeze', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.leaveFrozen=false; g.thrift=99; g.patience=30000; g.noExit.add(74); g.noExit.add(75); const L=()=>g.town.monsters.filter(m=>m.isAlive&&/Lord/.test(m.getName())); g.say(L().map(m=>m.curLoc.x+','+m.curLoc.y+' par '+m.status[Status.PARALYZED]).join(' | ')); await g.sweep({only:m=>/Drake Lord/.test(m.getName()),rest:0}); g.say(g.status()+g.foes()+L().map(m=>m.curLoc.x+','+m.curLoc.y+' par '+m.status[Status.PARALYZED]).join(' | ')); if (L().length) g.fail('lords left');
} };
