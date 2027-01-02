import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '134-lever', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.leaveFrozen=false; g.thrift=99; g.patience=30000; g.noExit.add(54); const inCh=(m:any)=>m.curLoc.x>=13&&m.curLoc.x<=20&&m.curLoc.y>=24&&m.curLoc.y<=30; await g.sweep({only:m=>g.isFrozen(m)&&inCh(m),rest:0}); g.thrift=0; g.say(g.status()+g.foes()); await g.go(19,28); for (let k=0;k<6&&g.fitness()<0.9;k++) { await g.sit(0.95,40); await g.heal(0.8); await g.cure(); } g.say(g.status()+g.foes()+JSON.stringify(g.at)); if (g.fitness()<0.8) g.fail('unrested'); g.say(g.party.pcs.map(p=>p.level+':'+p.skillPts).join());
} };
