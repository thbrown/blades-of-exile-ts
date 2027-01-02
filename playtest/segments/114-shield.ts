import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '113-report', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; await g.drop(/Bronze (Short|Club|Knife|Axe)|Iron Knife|Crude Shield|Exotic Herbs|Wand of Venom|^Leather Gloves|Dust of Choking|Poison Potion|Weak Poison/); await g.talk('Levy','rewa'); g.say(g.party.pcs.map(p=>p.items.filter(i=>i.variety&&/shield/i.test(i.fullName)).map(i=>i.fullName+' l'+i.itemLevel+' b'+i.bonus+' p'+i.protection+' w'+i.weight+' v'+i.value+' ab'+(i as any).e3Ability)).join('|')); await g.chores({id:'Habecker',train:'Yanmitho'}); g.say(g.pack().slice(0,900)); g.say(g.status());
} };
