import { Universe } from '../src/universe/universe';
import { GameRng } from '../src/core/rng';
import { PartyPreset } from '../src/universe/player';
import { GameSession } from '../src/game/session';
import { loadExile3 } from './load';
import { Skill, Trait } from '../src/universe/skills';
import { SPELLS, Spell, spellName } from '../src/data/spell';
const t0=Date.now();
const scen = await loadExile3();
console.log('load ms', Date.now()-t0, 'towns', scen.towns.length, 'out', scen.outWidth, scen.outHeight, 'start', scen.startTown, scen.townStart);
const u = new Universe(scen, new GameRng(), PartyPreset.DEFAULT);
const s = new GameSession(u); s.startNewGame(true);
for (const pc of u.party.pcs) console.log(pc.name, 'L', pc.level, 'race', pc.race, 'hp', pc.maxHealth,'sp',pc.maxSp,'skp',pc.skillPts, pc.skills.map((v,i)=>v?`${Skill[i]}${v}`:'').filter(Boolean).join(' '), pc.traits.map((v,i)=>v?Trait[i]:'').filter(Boolean).join(','), '|', pc.items.map((it,i)=>it.variety?it.fullName+(pc.equip[i]?'*':''):'').filter(Boolean).join(', '), '| M', pc.mageSpells.map((v,i)=>v?i:-1).filter(i=>i>=0).join(','), 'P', pc.priestSpells.map((v,i)=>v?i:-1).filter(i=>i>=0).join(','));
console.log('gold',u.party.gold,'food',u.party.food, 'flags', JSON.stringify(scen.featureFlags).slice(0,1500));
for (const k of Object.keys(SPELLS)) { const n=Number(k); const i=SPELLS[n as Spell]!; if (n<62|| (n>=100&&n<162)) process.stdout.write(`${n}:${Spell[n]} L${i.level} c${i.cost} r${i.refer} rng${i.range??'-'} s${i.select??0} w${i.when}; `); }
