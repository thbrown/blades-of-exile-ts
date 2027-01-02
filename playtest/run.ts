/**
 * Plays segments of a game of Exile III, each from one save to the next.
 *
 *   vite-node playtest/run.ts play <segment> [--from save] [--seed n] [--tries n]
 *   vite-node playtest/run.ts probe <file|-> --from <save>    look around, save nothing
 *   vite-node playtest/run.ts replay [segment] [--since segment]   the whole game again, from the recorded seeds
 *
 * A segment that throws (stuck, wiped out, lost someone it shouldn't) is
 * reloaded and tried again with the next seed, as a player reloads a save.
 */
import { gzipSync, gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadExile3 } from './load';
import type { Tape } from './tape';
import { readTar } from '../src/fileio/tarball';
import { PlayerAgent, Stuck, Wiped } from './player';

export interface Segment { from?: string; deathsOk?: boolean; run(g: PlayerAgent): Promise<void> }
const dir = new URL('.', import.meta.url).pathname; const saves = `${dir}saves`; mkdirSync(saves, { recursive: true });
const tapes = `${dir}tapes`; mkdirSync(tapes, { recursive: true });
const ledgerFile = `${dir}ledger.json`;
interface Entry { name: string; from: string | null; seed: number; attempts: number; sha: string; day: number; stats: PlayerAgent['stats']; deaths: string[]; note: string }
const ledger: Entry[] = existsSync(ledgerFile) ? JSON.parse(readFileSync(ledgerFile, 'utf8')) as Entry[] : [];
const [cmd, name, ...rest] = process.argv.slice(2);
const opt = (o: string) => { const i = rest.indexOf(`--${o}`); return i >= 0 ? rest[i + 1] : undefined; };
const scen = await loadExile3();
const { restoreScenarioState } = await import('../src/data/scenarioState');
/** A save's contents, without the times the archive's headers carry. */
const sha = (b: Uint8Array) => { const h = createHash('sha256'); for (const e of readTar(new Uint8Array(gunzipSync(b)))) h.update(e.name).update(e.data); return h.digest('hex').slice(0, 12); };

async function once(seg: Segment, from: string | null, seed: number): Promise<{ g: PlayerAgent; err: Error | null }> {
  if (scen.pristine) restoreScenarioState(scen, scen.pristine);
  const g = new PlayerAgent(scen, seed, from ? new Uint8Array(readFileSync(`${saves}/${from}.save`)) : undefined);
  try { await g.settle(); await seg.run(g); await g.settle(); const gone = g.party.pcs.filter((p) => [2, 3, 4].includes(p.mainStatus)).map((p) => p.name); if (gone.length && !seg.deathsOk) throw new Wiped(`ends with ${gone.join(', ')} dead`); if (g.deaths.length && !seg.deathsOk) throw new Wiped(`lost ${g.deaths.join(', ')}`); return { g, err: null }; }
  catch (e) { return { g, err: e as Error }; }
}
const show = (g: PlayerAgent) => {
  // Brief by default: routine fights, loot and searches are counted, not listed.
  const routine = /^  (fight|loot|look\(|found in|outfit|camped|waited|locked door|story|pc:)/; let n = 0;
  const lines = rest.includes('--full') ? g.out : g.out.filter((l) => { const r = routine.test(l) && !/STAYED SHUT|Amulet|Ring|Steel|Magic/.test(l); if (r) n++; return !r; }).map((l) => /^  ["?]/.test(l) ? l.slice(0, 260) : l);
  if (n) lines.push(`  (${n} routine lines; fights ${g.stats.fights}, met ${g.stats.kills}, spells ${g.stats.spells}, steps ${g.stats.steps})`);
  const o = lines.join('\n'); const cap = Number(opt('cap') ?? 1500); return o.length > cap ? `${o.slice(0, cap * 0.4)}\n …${o.length - cap} chars…\n${o.slice(-cap * 0.6)}` : o; };

if (cmd === 'probe') {
  const mod = await import(pathToFileURL(resolve(name!)).href) as { default: Segment };
  const { g, err } = await once(mod.default, opt('from') ?? null, Number(opt('seed') ?? 1));
  console.log(show(g)); if (err) console.log(`ERR ${err instanceof Stuck || err instanceof Wiped ? err.message : err.stack}`); console.log(g.status());
} else if (cmd === 'play') {
  const mod = await import(pathToFileURL(`${dir}segments/${name}.ts`).href) as { default: Segment };
  const from = opt('from') ?? mod.default.from ?? null; const first = Number(opt('seed') ?? 1); const tries = Number(opt('tries') ?? 1); let ok = false;
  let last = ''; let same = 0;
  for (let s = first; s < first + tries && !ok; s++) {
    const { g, err } = await once(mod.default, from, s);
    if (err) { if (tries === 1 || s === first + tries - 1) { console.log(show(g)); console.log(g.status()); } console.log(`seed ${s} FAILED: ${err instanceof Stuck || err instanceof Wiped ? err.message : err.stack}`); const why = String((err as Error).message); same = why === last ? same + 1 : 1; last = why; if (same >= 3) { console.log('the same wall three times: no luck will change that'); console.log(show(g)); console.log(g.status()); break; } continue; }
    const data = g.won ? null : g.save(); if (data) writeFileSync(`${saves}/${name}.save`, data);
    writeFileSync(`${tapes}/${name}.tape.gz`, gzipSync(JSON.stringify({ seed: s, from, ...g.tape })));
    const old = ledger.find((e) => e.name === name);
    const e: Entry = { name: name!, from, seed: s, attempts: (old?.attempts ?? 0) + (s - first + 1), sha: data ? sha(data) : 'WON', day: g.day, stats: g.stats, deaths: g.deaths, note: g.status().split('\n')[0]! };
    if (old) ledger[ledger.indexOf(old)] = e; else ledger.push(e);
    writeFileSync(ledgerFile, JSON.stringify(ledger, null, 1)); console.log(show(g)); console.log(`SAVED ${name} (seed ${s}, ${e.sha})\n${g.status()}`); ok = true;
  }
  if (!ok) process.exitCode = 1;
} else if (cmd === 'replay') {
  // Follow the chain back from the last segment, then play it forward.
  const chain: Entry[] = []; for (let e = ledger.find((x) => x.name === (name ?? ledger[ledger.length - 1]!.name)); e; e = ledger.find((x) => x.name === e!.from)) chain.unshift(e);
  let bad = 0; let save: Uint8Array | undefined;
  // `--since <segment>`: take that segment's save as given, and replay what follows it.
  const since = opt('since'); if (since) { const i = chain.findIndex((e) => e.name === since); if (i < 0) throw new Error(`no segment ${since} on the way there`); chain.splice(0, i + 1); save = readFileSync(`${saves}/${since}.save`); }
  for (const e of chain) {
    const t = JSON.parse(gunzipSync(readFileSync(`${tapes}/${e.name}.tape.gz`)).toString()) as Tape & { seed: number };
    if (scen.pristine) restoreScenarioState(scen, scen.pristine);
    const g = new PlayerAgent(scen, t.seed, save, t); let got: string;
    try { await g.playTape(); if (g.won) got = 'WON'; else { save = g.save(); got = sha(save); } } catch (err) { got = `FAILED ${(err as Error).message}`; }
    const same = got === e.sha; if (!same) bad++;
    console.log(`${same ? 'ok  ' : 'DIFF'} ${e.name.padEnd(20)} ${String(t.ops.length).padStart(6)} ops  day ${g.day}  ${got}${same ? '' : ` (was ${e.sha})`}`);
    if (!same) break;
  }
  console.log(bad ? `${bad} segment(s) differ` : 'The whole game replayed identically.'); process.exitCode = bad ? 1 : 0;
}
