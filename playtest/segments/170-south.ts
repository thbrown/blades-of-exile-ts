import { PlayerAgent, Spell, Skill, Status } from '../player'; void Spell; void Skill;
export default { from: '169-fort', async run(g: PlayerAgent) {
g.quiet=true; g.strict=true; await g.mount(40); await g.toTown(8); for (const [w] of [['Iron Rations']]) for (let k=0;k<6&&g.party.food<350;k++) await g.chores({food:['Ginny','food',w!]}).catch((e:any)=>g.say('f '+e)); g.say('food '+g.party.food); if (g.party.food<200) g.fail('food '+g.party.food); await g.leave(); for (let i=0;i<4;i++) g.answer(/^yes|^attack/i); await g.mount(40); for (let k=0;k<8&&(g.at.x!==274||g.at.y!==75);k++) await g.go(274,75,{near:0} as any).catch((e:any)=>g.say('go '+String(e).slice(0,140))); g.say('spire '+JSON.stringify(g.at)+g.status()); if (g.at.y!==75) g.fail('not there '+JSON.stringify(g.at));
} };
