import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '159-beaten', async run(g: PlayerAgent) {
g.quiet=true; g.strict=false; const A=g as any; const T=g.party.pcs[1]!; 
await g.drop(/Cursed Halberd|Cursed Knife|Piece of Paper|^Boots$|Dust of Choking|Skribbane|Brew of Lethe/); g.say('T load '+T.items.reduce((a:number,i:any)=>a+(i.variety?i.weight:0),0)+' at '+JSON.stringify(g.at));
await g.go(12,2); const n=g.full.length; g.answer('Onward'); await A.hand.adjTownLook({x:12,y:1}); await g.settle(); g.clearAnswers(); const why=g.full.slice(n).map(s=>s.trim()).join(' / ').slice(0,200); g.say(why); if (/explosion|takes/.test(why)) g.fail('trap went off');
const b=g.town.items.find(i=>/Black Hal/.test(i.fullName)); if (b) g.say('take '+A.grab(b,1)); await A.hand.afterPartyTurn(); await g.settle();
const sp=T.items.findIndex((x,k)=>/Magic Spear/.test(x.fullName)&&T.equip[k]); if (sp>=0) A.hand.toggleEquip(1,sp); const h=T.items.findIndex(x=>/Black Halberd/.test(x.fullName)); if (h<0) g.fail('not taken'); A.hand.toggleEquip(1,h); g.say('wields '+T.items.filter((x,k)=>T.equip[k]&&x.variety).map(x=>x.fullName+' L'+x.itemLevel+'+'+x.bonus).join(', ')); if (!T.equip[h]) g.fail('not wielded: '+g.full.slice(-3).join(' / '));
} };
