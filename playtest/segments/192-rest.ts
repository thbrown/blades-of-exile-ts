import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '191-west', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.noExit.add(60); const C=()=>g.town.monsters.find(m=>m.isAlive&&/Crystal/.test(m.getName()))!; for (let k=0;k<90&&(C().health>200||g.fitness()<0.97)&&g.party.food>40;k++) await g.wait(); g.say('crystal '+C().health+' '+JSON.stringify(g.at)+g.status()+' awake '+g.town.monsters.filter(m=>m.isAlive&&(m as any).active===2).length);
} };
