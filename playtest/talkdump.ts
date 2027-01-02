/** Everything one person can say, keyed by word: `vite-node playtest/talkdump.ts <personality|town:N>`. */
import { loadExile3 } from './load'; import './player';
const sc = await loadExile3(); const a = process.argv[2]!; const full = process.argv[3] ? Number(process.argv[3]) : 260;
const ps = a.startsWith('town:') ? [...new Set(sc.towns[Number(a.slice(5))]!.creatures.map((c) => c.personality).filter((p) => p >= 0))] : a.split(',').map(Number);
for (const p of ps) { const t = sc.townTalk[Math.floor(p / 10)]!; const pr = t.people[p % 10]!; console.log(`== p${p} ${pr.title}: ${pr.job.slice(0, 160)}`);
  for (const n of t.talkNodes) if (n.personality === p) console.log(`  ${n.link1}/${n.link2} t${n.type} [${n.extras.join(',')}] ${n.str1.slice(0, full)}${n.str2 ? ` || ${n.str2.slice(0, full)}` : ''}`); }
