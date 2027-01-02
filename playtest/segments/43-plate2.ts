import { PlayerAgent, Spell, Skill } from '../player'; void Spell; void Skill;
export default { from: '42-plate', async run(g: PlayerAgent) {
const strip=(pc:number,re:RegExp)=>{ const i=g.party.pcs[pc]!.items.findIndex(x=>re.test(x.fullName)); if (i>=0&&g.party.pcs[pc]!.equip[i]) (g as any).hand.toggleEquip(pc,i); };
strip(0,/Bronze Chain/); strip(2,/Bronze Studded/); strip(2,/Bronze Greathelm/); await g.drop(/^Bronze (Chain|Studded|Greathelm)/); await g.hail('Ehrenfeld'); await g.ask('purc'); await g.buy('Iron Plate',0,1); await g.buy('Steel Studded Armor',2,1); await g.buy('Iron Greathelm',2,1); g.bye(); await g.outfit(); 
} };
