import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '180-lever', async run(g: PlayerAgent) {
g.quiet=true; g.strict=false; g.noExit.add(33); g.first=/Demon Golem/; for (let k=0;k<14&&g.fitness()<0.97&&g.party.food>120;k++) { await g.sit(0.99,12).catch((e:any)=>g.say('sit '+e)); await g.heal(0.9); } g.say('rested '+g.status()+' awake '+g.town.monsters.filter(m=>m.isAlive&&(m as any).active===2).map(m=>m.getName()+m.curLoc.x+','+m.curLoc.y+'h'+m.health).join(' ')); if (g.party.pcs.some(p=>p.mainStatus!==1)) g.fail('dead'); if (g.fitness()<0.9) g.fail('tired');
} };
