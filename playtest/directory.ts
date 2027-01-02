/** Who sells, trains, buys, heals and lodges, where, and the word to say: `vite-node playtest/directory.ts > playtest/DIRECTORY.txt`. */
import { loadExile3 } from './load';
import { TalkNodeType as T } from '../src/data/talking';
import './player';
const sc = await loadExile3(); const at = new Map<number, number>();
sc.towns.forEach((t, ti) => t.creatures.forEach((c) => { if (c.personality >= 0 && !at.has(c.personality)) at.set(c.personality, ti); }));
const out: [number, string][] = [];
for (const tt of sc.townTalk) for (const n of tt.talkNodes) {
  if (n.type < T.INN || n.type === T.DEP_ON_TIME || n.type === T.DEP_ON_TIME_AND_EVENT || n.type === T.DEP_ON_TOWN || n.type >= T.END_FORCE) continue;
  const w = at.get(n.personality); if (w === undefined) continue;
  let x = n.extras.slice(0, 4).join(',');
  if (n.type === T.SHOP) { const s = sc.shops[n.extras[1]!]; if (s) { const it: string[] = []; for (let i = 0; i < s.size; i++) { const e = s.getItem(i); if (e.type) it.push(`${e.item.fullName}${e.item.value ? `(${e.item.value})` : ''}`); } x = `adj${n.extras[0]} ${s.name}: ${it.join(', ')}`; } }
  out.push([w, `${w} ${sc.towns[w]!.name} | ${sc.townTalk[Math.floor(n.personality / 10)]?.people[n.personality % 10]?.title} p${n.personality} | ${T[n.type]} "${n.link1}/${n.link2}" | ${x}`]);
}
console.log(out.sort((a, b) => a[0] - b[0]).map((o) => o[1]).join('\n'));
