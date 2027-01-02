import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '84-home', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; g.patience=9000; g.noExit.add(70); g.wary=0.35; g.leaveFrozen=true; g.rich=true; g.quaff=0.45; const tp=[14,15,16,17,18,19,20,21,22,23].map(i=>g.spot(i,70)); const f=(x:number,y:number)=>g.townNum===70&&tp.some(p=>p.x===x&&p.y===y); g.forbid=f; const ring=()=>{ const h=g.hasItem(/Ring of Mag/)!; return g.party.pcs[h[0]]!.items[h[1]]!.charges; };
const port=async(x:number,y:number,nx:number,ny:number)=>{ await g.sneak(nx,ny,{near2:1}); g.forbid=null; g.answer(/yes/i); await g.go(x,y).catch(()=>0); g.clearAnswers(); g.forbid=f; g.say(JSON.stringify(g.at)); };
await port(6,22,6,21); if (g.at.x!==12) g.fail('portal'); await port(1,46,1,45); if (g.at.y!==9) g.fail('portal 2'); g.say('ring '+ring()); await g.heal(0.9); await g.brim(0.6); await g.sneak(36,1,{near2:1}); await g.sneak(38,23,{near2:1}); await g.heal(0.9); await g.brim(0.6); await g.heal(0.9); await g.brim(0.6); g.noExit.delete(70); await g.leave(); g.say('ring '+ring()+' '+g.status()); g.rich=false;
g.say('bands '+JSON.stringify((g as any).bands?.()??'')); if (ring()<6) g.fail('ring '+ring()); if (Math.min(...g.party.pcs.map(p=>p.curHealth/p.maxHealth))<0.6) g.fail('hurt');
await g.toTown(164); g.say(JSON.stringify(g.at)+g.status());
} };
