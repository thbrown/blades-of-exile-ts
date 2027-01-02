/**
 * The recorded playthrough as a film: a frame after every step, blow and
 * spell, drawn by the game's own `Screen` and piped to ffmpeg. Dialog boxes
 * aren't drawn, as the harness answers them without opening any.
 *
 *   npm i --no-save @napi-rs/canvas
 *   npx vite-node playtest/video.ts <out.mp4> [--fps 60] [--crf 30] [--from name] [--to name] [--every 1]
 */
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { CHROME_SHEETS, Screen } from '../src/render/screen';
import { SheetStore } from '../src/render/sheets';
import { installSheetOverrides, loadCustomSheets } from '../src/render/customPics';
import { EXILE3_PICTURES, EXILE3_SHEET_OVERRIDES } from '../src/platform/exile3';
import { restoreScenarioState } from '../src/data/scenarioState';
import { FsSource } from '../src/fileio/source';
import { loadExile3 } from './load';
import { PlayerAgent } from './player';
import type { Tape } from './tape';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const C: any = createRequire(process.env.CANVAS_FROM ?? import.meta.url)('@napi-rs/canvas');
const G = globalThis as Record<string, unknown>;
const at = (p: string) => fileURLToPath(new URL(p, import.meta.url));
G.document = { createElement: () => C.createCanvas(1, 1) };
G.OffscreenCanvas = function (w: number, h: number) { return C.createCanvas(w, h) as object; };
G.ImageData = C.ImageData;
const toCanvas = async (src: unknown): Promise<unknown> => {
  if (src instanceof Blob) { const i = await C.loadImage(Buffer.from(await src.arrayBuffer())); const c = C.createCanvas(i.width, i.height); c.getContext('2d').drawImage(i, 0, 0); return c; }
  const d = src as { data?: Uint8ClampedArray; width: number; height: number }; const c = C.createCanvas(d.width, d.height);
  if (d instanceof C.ImageData) c.getContext('2d').putImageData(d, 0, 0); else c.getContext('2d').drawImage(d, 0, 0); return c;
};
G.createImageBitmap = toCanvas;
for (const [f, n] of [['plain', 'BoEPlain'], ['bold', 'BoEBold'], ['dungeon', 'BoEDungeon'], ['maidenword', 'BoEMaidenword']]) C.GlobalFonts.registerFromPath(at(`../public/data/fonts/${f}.ttf`), n);

const args = process.argv.slice(2); const opt = (n: string, d: string) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1]! : d; };
const out = args[0]!; const fps = opt('fps', '60'); const every = Number(opt('every', '1')); const W = 606; const H = 430;
const ledger = JSON.parse(readFileSync(at('ledger.json'), 'utf8')) as { name: string; from: string }[];
const by = new Map(ledger.map((e) => [e.name, e])); let n: string | undefined = opt('to', ledger.at(-1)!.name); const first = opt('from', '');
const chain: string[] = []; while (n && by.has(n)) { chain.unshift(n); if (n === first) break; n = by.get(n)!.from; }

const scen = await loadExile3(); const store = new SheetStore();
const names = [...CHROME_SHEETS, 'ter1', 'ter2', 'ter3', 'ter4', 'ter5', 'teranim', 'scenpics', 'staticons', ...Array.from({ length: 11 }, (_, i) => `monst${i + 1}`)];
for (const s of names) { const f = at(`../public/data/graphics/${s}.png`); if (existsSync(f)) await store.loadBytes(s, readFileSync(f)); }
const src = new FsSource(at('../public/scenarios/exile3')); await loadCustomSheets(store, scen, src);
await installSheetOverrides(store, new Map(await Promise.all([...EXILE3_SHEET_OVERRIDES, ...EXILE3_PICTURES].map(async (k) => [k, await src.getBinary(`graphics/${k}.png`)] as [string, Uint8Array]))));
const canvas = C.createCanvas(W, H); const ctx = canvas.getContext('2d'); ctx.imageSmoothingEnabled = false;
const screen = new Screen(ctx, store);
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', fps, '-i', '-', '-c:v', 'libx264', '-preset', opt('preset', 'slow'), '-tune', 'animation', '-crf', opt('crf', '30'), '-g', '600', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
let frames = 0; let seen = 0;
const MOVES = new Set(['move', 'combatMove', 'aimCombat', 'castTargets', 'aimTown', 'talkTo', 'chooseTalkNode', 'buyShopItem', 'startCombat', 'endCombat']);
const t0 = Date.now();
for (const name of chain) {
  const tape = JSON.parse(gunzipSync(readFileSync(at(`tapes/${name}.tape.gz`))).toString()) as Tape & { seed: number; from: string };
  const save = by.has(tape.from) ? readFileSync(at(`saves/${tape.from}.save`)) : undefined;
  if (scen.pristine) restoreScenarioState(scen, scen.pristine);
  const g = new PlayerAgent(scen, tape.seed, save, tape);
  const snap = async (hold = 1) => {
    if (seen++ % every) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); screen.draw(g.session);
    const px = canvas.data() as Buffer; for (let i = 0; i < hold; i++) { frames++; if (!ff.stdin.write(Buffer.from(px))) await once(ff.stdin, 'drain'); }
  };
  let due = 0;
  await g.playTape(async (op) => {
    const what = String(op[0]);
    if (MOVES.has(what)) due = /alk|uyShop/.test(what) ? 20 : 1;
    if (due && what === 'settle') { await snap(due); due = 0; }
  });
  console.log(`${name}: ${frames} frames, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
ff.stdin.end(); await once(ff, 'close');
