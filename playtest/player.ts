/**
 * An honest headless player for Exile III: every change to the game goes
 * through the same GameSession calls the keyboard, mouse and dialogs make.
 * No teleports, no killMonst, no flag writes. It knows the maps (it may read
 * terrain it has not explored, as a player with a walkthrough does), but the
 * party has to walk, fight, pay and train.
 *
 * Verbs are goal-sized ("walk there", "win this fight", "ask about these
 * words"), so whoever is playing spends words on decisions, not key presses.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GameRng } from '../src/core/rng';
import { Direction, dist, type Location } from '../src/core/location';
import { FieldType } from '../src/data/fields';
import { ItemType, type Item } from '../src/data/item';
import type { Scenario } from '../src/data/scenario';
import { ShopItemType } from '../src/data/shop';
import { DamageType } from '../src/data/monster';
import { MonstAbil, MonstGen } from '../src/data/monsterAbility';
import { Spell, SPELLS, SpellRefer } from '../src/data/spell';
import { SpecType } from '../src/data/special';
import { TerObstruct, TerSpec } from '../src/data/terrain';
import { STRING_TABLES, setStrings } from '../src/data/strings';
import { applySave, saveGame } from '../src/fileio/saveIo';
import { SpendXp, XpMode } from '../src/game/createPc';
import { ItemShopMode, specPrice } from '../src/game/itemShop';
import { GameMode, isCombat } from '../src/game/modes';
import { doRest } from '../src/game/rest';
import { GameSession } from '../src/game/session';
import { pcCanCastSpell } from '../src/game/spellCast';
import { perform, recorder, settleGame, type Act, type Tape } from './tape';
import type { ChoiceButton, SpecialHost } from '../src/game/specials/context';
import { TalkAction } from '../src/game/talk';
import { curWeight, equipItem, maxWeight } from '../src/universe/inventory';
import { PartyPreset, type Player } from '../src/universe/player';
import { MainStatus, PartyStatus, Skill, Status } from '../src/universe/skills';
import { CHARM_ODDS, CreatureStatus, type Creature } from '../src/universe/creature';
import { Universe } from '../src/universe/universe';

for (const name of STRING_TABLES)
  setStrings(name, readFileSync(fileURLToPath(new URL(`../public/data/strings/${name}.txt`, import.meta.url)), 'utf8'));

export const DIRS: [number, number, Direction][] = [
  [0, -1, Direction.N], [1, -1, Direction.NE], [1, 0, Direction.E], [1, 1, Direction.SE],
  [0, 1, Direction.S], [-1, 1, Direction.SW], [-1, 0, Direction.W], [-1, -1, Direction.NW],
];
const k = (x: number, y: number) => x * 1000 + y;
/** Said so often, and meaning so little, that the log leaves it out. */
const NOISE = /^\s*(Moved:|Pause\.|Blocked:|Now active|Now shopping|Resting|Long wait|Combat!|End combat|Set active|\(Hit|Target spell|Fire: Select|Throw: Select|Door locked)/;

export class Stuck extends Error {}
export class Wiped extends Error {}
export interface WalkOpts { avoid?: boolean; spots?: boolean; near?: number; max?: number; fight?: boolean; water?: boolean; lava?: boolean; locked?: boolean }

export class PlayerAgent {
  readonly univ: Universe;
  readonly session: GameSession;
  /** What the person at the keyboard sees of this run: short. */
  readonly out: string[] = [];
  /** Everything the game printed, for findings. */
  readonly full: string[] = [];
  readonly deaths: string[] = [];
  won = false;
  readonly tape: Tape = { ops: [], answers: [] };
  /** Every change to the game goes through this, and onto the tape. */
  private hand!: Act;
  private dice = new GameRng();
  private roll(lo: number, hi: number): number { return this.dice.getRan(1, lo, hi); }
  private grab(it: Item, pc: number): string { return this.hand.take((this.univ.town ?? this.univ.departedTown)!.items.indexOf(it), pc) as string; }
  private nested = false;
  private note<T extends number | string>(ask: () => T): T { const v = this.script ? this.script.answers[this.answered++] as T : ask(); if (v === undefined) throw new Error('the tape has no answer for this dialog'); this.tape.answers.push(v); return v; }
  private answered = 0; private played = 0;
  private async playNested(): Promise<void> { for (;;) { const op = this.script!.ops[this.played]; if (!op || !op[0].startsWith('@')) return; this.played++; await perform(this.session, [op[0].slice(1), ...op.slice(1)]); } }
  /** Play a tape: the recorded operations and answers, and nothing else. */
  async playTape(after?: (op: readonly unknown[]) => Promise<void>): Promise<void> {
    while (this.played < this.script!.ops.length) { const op = this.script!.ops[this.played++]!; await perform(this.session, op); if (after) await after(op); }
    await settleGame(this.session); if (this.answered !== this.script!.answers.length) throw new Error(`the tape has ${this.script!.answers.length - this.answered} answers nobody asked for`);
  }
  /** Worth in gold below which loot is left on the floor. */
  lootMin = 8;
  /** Worthless things worth taking all the same: a paper a quest wants, say. */
  want: RegExp | null = null;
  /** Use big spells freely (true), or save points for the hard fights. */
  stats = { fights: 0, rounds: 0, steps: 0, spells: 0, kills: 0 };
  private answers: (RegExp | number)[] = [];
  private nums: number[] = [];
  private texts: string[] = [];
  private picks: number[] = [];
  quiet = false;
  private blocked = new Map<string, Set<number>>();

  constructor(readonly scen: Scenario, readonly seed: number, save?: Uint8Array, private readonly script: Tape | null = null) {
    const rng = new GameRng();
    rng.seedGame(seed); this.dice.seedGame(seed + 77);
    this.univ = new Universe(scen, rng, PartyPreset.DEFAULT);
    this.session = new GameSession(this.univ);
    this.hand = recorder(this.session, this.tape, () => this.nested);
    this.session.attachSpecials(this.host());
    const add = this.univ.addStringToBuf.bind(this.univ);
    this.univ.addStringToBuf = (line: string) => { this.full.push(line); add(line); };
    this.session.onLockedDoor = async (where) => { this.nested = true; try { if (this.script) await this.playNested(); else await this.openLocked(where); } finally { this.nested = false; } };
    this.session.onPartyDeath = () => { this.dead = true; };
    this.session.onVictory = () => { this.won = true; };
    this.session.onTrain = () => { this.canTrain = true; };
    this.session.onConfirmBoatBridge = async () => true;
    if (save) {
      applySave(save, this.univ);
      this.session.resumeLoadedGame();
    } else this.session.startNewGame();
  }
  dead = false;
  /** A wrong answer to a dialog: specials swallow throws, so it waits here for the next settle. */
  private err: Error | null = null;
  canTrain = false;

  save(): Uint8Array {
    if (isCombat(this.session.mode) || this.party.isSplit()) throw new Error('cannot save here');
    return saveGame(this.univ);
  }

  // ----------------------------------------------------------------- output
  say(s: string): void { if (this.out.slice(-6).includes(s) && /^  ["(?]/.test(s)) return; this.out.push(s); }
  /** Lines since the mark that are worth reading. */
  private newsFrom(mark: number): string[] {
    return this.full.slice(mark).filter((l) => !NOISE.test(l));
  }

  get party() { return this.univ.party; }
  get town() { return this.univ.town!; }
  get outdoors(): boolean { return this.session.isOutdoors; }
  get townNum(): number { return this.outdoors ? -1 : this.party.townNum; }
  get at(): Location { return this.outdoors ? this.global : this.party.townLoc; }
  get global(): Location {
    const { outdoorCorner, outLoc } = this.party;
    return { x: outdoorCorner.x * 48 + outLoc.x, y: outdoorCorner.y * 48 + outLoc.y };
  }
  get day(): number { return this.party.calcDay(); }
  flag(offset: number): number { const n = offset; void n; throw new Error('use sdf(row,col)'); }
  sdf(r: number, c: number): number { return this.party.getSdf(r, c); }

  status(): string {
    const p = this.party;
    const pcs = p.pcs.map((c, i) => {
      if (c.mainStatus === MainStatus.ABSENT) return '';
      const st = [Status.POISON, Status.DISEASE, Status.DUMB, Status.ACID].filter((s) => (c.status[s] ?? 0) > 0).map((s) => Status[s]![0]).join('');
      return `${i}${c.name.slice(0, 5)} L${c.level} ${c.curHealth}/${c.maxHealth}h ${c.curSp}/${c.maxSp}s${c.skillPts ? ` skp${c.skillPts}` : ''}${st ? ` !${st}` : ''}${c.mainStatus === MainStatus.ALIVE ? '' : ` ${MainStatus[c.mainStatus]}`}`;
    }).filter(Boolean).join(' | ');
    const where = this.outdoors ? `outdoors (${this.at.x},${this.at.y})` : `town ${this.townNum} ${this.town.record.name} (${this.at.x},${this.at.y})`;
    return `[day ${this.day}] ${where} gold ${p.gold} food ${p.food}\n  ${pcs}`;
  }

  pack(pc?: number): string {
    return this.party.pcs.map((c, i) => (pc === undefined || pc === i) ? `${i}${c.name} (${curWeight(c)}/${maxWeight(c)}): ${c.items.map((it, j) => it.variety ? `${j}:${it.ident ? it.fullName : `?${it.name}`}${it.charges > 1 ? `x${it.charges}` : ''}${c.equip[j] ? '*' : ''}` : '').filter(Boolean).join(', ')}` : '').filter(Boolean).join('\n');
  }

  /** The people here, and where. */
  /** The hostile kinds here with their levels and health, toughest first. */
  foes(): string {
    const c = new Map<string, number>(); for (const m of this.town.monsters) if (m.isAlive && !m.isFriendly) { const n = `${m.getName()} L${m.mon.level} ${m.health}h`; c.set(n, (c.get(n) ?? 0) + 1); }
    return [...c].sort((a, b) => Number(/L(\d+)/.exec(b[0])![1]) - Number(/L(\d+)/.exec(a[0])![1])).map(([n, v]) => `${v}x ${n}`).join(', ');
  }
  who(re = /./): string {
    return this.town.monsters.filter((m) => m.isAlive && re.test(`${m.getName()} ${this.title(m)}`))
      .map((m) => `${this.title(m) || m.getName()}${m.isFriendly ? '' : '!'}(${m.curLoc.x},${m.curLoc.y})p${m.personality}`).join(', ');
  }
  title(m: Creature): string {
    if (m.personality < 0) return '';
    return this.scen.townTalk[Math.floor(m.personality / 10)]?.people[m.personality % 10]?.title ?? '';
  }

  /** ASCII map of part of the town (or the outdoors, in whole-map squares). */
  map(x0: number, y0: number, x1: number, y1: number): string {
    const rows: string[] = [];
    const legend = new Map<string, string>();
    const spots = this.outdoors ? null : new Set(this.town.record.specialLocs.filter((l) => l.spec >= 0).map((l) => k(l.x, l.y)));
    for (let y = y0; y <= y1; y++) {
      let r = String(y).padStart(3) + ' ';
      for (let x = x0; x <= x1; x++) {
        const t = this.ter(x, y);
        if (t < 0) { r += ' '; continue; }
        const ty = this.univ.terrainType(t);
        let c = '.';
        if (ty.special === TerSpec.TOWN_ENTRANCE) c = 'O';
        else if (ty.special === TerSpec.UNLOCKABLE) c = 'L';
        else if (ty.special === TerSpec.CHANGE_WHEN_STEP_ON) c = ty.blockage === TerObstruct.BLOCK_MOVE_AND_SIGHT && /wall/i.test(ty.name) ? 'S' : '+';
        else if (ty.special === TerSpec.CHANGE_WHEN_USED || ty.special === TerSpec.CALL_SPECIAL_WHEN_USED) c = 'u';
        else if (ty.special === TerSpec.DAMAGING || ty.special === TerSpec.DANGEROUS) c = 'x';
        else if (ty.special === TerSpec.IS_A_CONTAINER) c = 'c';
        else if (ty.special === TerSpec.CONVEYOR) c = '>';
        else if (ty.boatOver) c = '~';
        else if (ty.blockage === TerObstruct.BLOCK_MOVE_AND_SIGHT) c = '#';
        else if (ty.blockage >= TerObstruct.BLOCK_MOVE) c = 'o';
        if (!this.outdoors) {
          if (spots!.has(k(x, y))) c = c === '.' ? '*' : c === '#' ? '%' : c;
          const m = this.town.monsterAt({ x, y }); if (m) c = m.isFriendly ? 'f' : 'M';
          if (this.town.hasField(x, y, FieldType.BARRIER_FORCE) || this.town.hasField(x, y, FieldType.BARRIER_FIRE)) c = '!';
        }
        if (x === this.at.x && y === this.at.y) c = '@';
        r += c;
      }
      rows.push(r);
    }
    void legend;
    return `    x from ${x0}\n${rows.join('\n')}`;
  }

  ter(x: number, y: number): number {
    if (this.outdoors) {
      const o = this.scen.outdoors[Math.floor(x / 48)]?.[Math.floor(y / 48)];
      return o ? o.terrain[x % 48]![y % 48]! : -1;
    }
    return this.town.isOnMap(x, y) ? this.town.record.terrain[x]![y]! : -1;
  }

  // --------------------------------------------------------------- dialogs
  answer(...a: (string | RegExp | number)[]): this { this.answers.push(...a.map((x) => typeof x === 'string' ? new RegExp(`^${x}$`, 'i') : x)); return this; }
  number(...n: number[]): this { this.nums.push(...n); return this; }
  text(...t: string[]): this { this.texts.push(...t); return this; }
  pickPc(...n: number[]): this { this.picks.push(...n); return this; }
  clearAnswers(): void { this.answers = []; this.nums = []; this.texts = []; this.picks = []; }

  private choose(strs: string[], labels: string[]): number {
    // A box with one button isn't a question: the planned answers are for what follows.
    const want = labels.length === 1 && !(this.answers[0] instanceof RegExp && this.answers[0].test(labels[0]!)) ? undefined : this.answers.shift();
    let i = -1;
    let auto = '';
    if (typeof want === 'number') i = want < 0 ? labels.length + want : want;
    else if (want) {
      i = labels.findIndex((l) => want.test(l));
      if (i < 0) { this.err = new Stuck(`no button ${want} in [${labels.join('/')}] for: ${strs.join(' ').slice(0, 300)}`); i = 0; }
    } else {
      // Nothing was planned for this: back out if there's a way to, and say so.
      if (this.outdoors) { i = labels.findIndex((l) => /^Yes$/i.test(l)); if (i < 0 || !labels.some((l) => /^Attack$/i.test(l)) || !/checkpoint|soldier/i.test(strs.join(' '))) i = labels.findIndex((l) => /^Attack$/i.test(l)); }
      if (i < 0) i = labels.findIndex((l) => /^Take( it)?$/i.test(l));
      if (i < 0) i = labels.findIndex((l) => /^(OK|Leave|No|Cancel|Refuse|Walk|Ignore|Step Away|Back|Stay)/i.test(l));
      if (i < 0) i = labels.length - 1;
      auto = labels.length > 1 ? ' (UNPLANNED)' : '';
    }
    this.say(`  ? [${labels.join('/')}] -> ${labels[i]}${auto} : ${strs.filter(Boolean).join(' | ').slice(0, 420)}`);
    return i;
  }

  private host(): SpecialHost {
    const { session, univ } = this;
    return {
      message: async (s1, s2) => { this.say(`  " ${[s1, s2].filter(Boolean).join(' | ').slice(0, 500)}`); },
      choice: async (strs, b: ChoiceButton[]) => this.note(() => this.choose(strs, b.map((x) => x.label))),
      story: async (title) => { this.say(`  story: ${title}`); },
      askText: async (prompt) => this.note(() => { const t = this.texts.shift() ?? ''; if (!/Ask about/.test(prompt)) this.say(`  ask: ${prompt} -> ${t}`); return t; }),
      askNum: async (min, _m, prompt) => this.note(() => { const n = this.nums.shift() ?? min; this.say(`  num: ${prompt} -> ${n}`); return n; }),
      panel: async (_l, caption) => this.note(() => { const n = this.nums.shift() ?? 0; this.say(`  panel: ${caption} -> ${n}`); return n; }),
      selectPc: async (_o, title) => this.note(() => { const n = this.picks.shift() ?? (/disarm/i.test(title) ? this.best((p) => p.skill(Skill.DISARM_TRAPS) * 10 + p.curHealth / 10) : this.firstAlive()); this.say(`  pc: ${title} -> ${n}`); return n; }),
      getNumOfItems: async (max) => max,
      startShop: (w, c, n) => session.startShopMode(w, c, n),
      startTalk: (m, p, t, pic) => session.startTalkMode(m, p, t, pic),
      sound: () => {},
      rest: (len, hp, sp) => doRest(univ, len, hp, sp, session.isOutdoors, session),
      moveParty: (where) => {
        if (session.inTown) univ.party.townLoc = { ...where }; else univ.party.outLoc = { ...where };
        session.center = { ...where }; session.updateExplored(where);
      },
      forceTown: (town, entryDir, where) => {
        if (entryDir === 9) session.forceTownEntry(town, where);
        session.startTownMode(town, entryDir); session.center = { ...univ.party.townLoc };
      },
      changeLevel: (town, where) => {
        if (where.x >= 0 && where.y >= 0) session.forceTownEntry(town, where);
        session.storeTownOnLeaving(); session.startTownMode(town, 9); session.center = { ...univ.party.townLoc };
      },
      endScenario: () => { this.won = true; this.say('*** THE SCENARIO HAS ENDED ***'); },
    };
  }
  firstAlive(): number { return this.party.pcs.findIndex((p) => p.mainStatus === MainStatus.ALIVE); }

  /** Operations after which a stretch is going nowhere. */
  patience = 25000;
  async settle(): Promise<void> {
    if (!this.script && this.tape.ops.length > this.patience) { this.patience = Infinity; throw new Stuck(`going nowhere: ${this.tape.ops.length} operations, at ${JSON.stringify(this.at)}`); }
    await this.hand.settle();
    if (this.err) { const e = this.err; this.err = null; throw e; }
    if (this.dead || !this.party.pcs.some((p) => p.mainStatus === MainStatus.ALIVE)) throw new Wiped(`killed by ${this.univ.town ? this.foes().slice(0, 160) : '?'}: party wiped out at ${JSON.stringify(this.at)} ${this.outdoors ? 'outdoors' : `town ${this.party.townNum}`}; ${this.full.filter((l) => !NOISE.test(l)).slice(-6).join(' / ').slice(0, 220)}`);
  }

  // --------------------------------------------------------------- walking
  private wayThrough(rec: { specials: Map<number, { type: SpecType; ex1a: number; ex2a: number }> }, spec: number): boolean {
    const n = rec.specials.get(spec);
    return n?.type === SpecType.CANT_ENTER && n.ex1a === 0 && n.ex2a === 1;
  }
  private bset(): Set<number> {
    const key = this.outdoors ? 'out' : String(this.townNum);
    let s = this.blocked.get(key); if (!s) this.blocked.set(key, s = new Set());
    return s;
  }

  /** Cheapest walkable route to within `near` of a square; null when there's none. */
  path(to: Location, o: WalkOpts = {}): Location[] | null {
    return this.outdoors ? this.outPath(to, o) : this.townPath(to, o);
  }

  private dijkstra(from: Location, goal: (x: number, y: number) => boolean, cost: (x: number, y: number, fx: number, fy: number) => number): Location[] | null {
    const best = new Map<number, number>(); const prev = new Map<number, number>();
    const buckets: number[][] = [[k(from.x, from.y)]]; best.set(k(from.x, from.y), 0);
    for (let d = 0; d < buckets.length; d++) {
      const b = buckets[d]; if (!b) continue;
      for (let bi = 0; bi < b.length; bi++) {
        const c = b[bi]!; if (best.get(c) !== d) continue;
        const x = Math.floor(c / 1000); const y = c % 1000;
        if (goal(x, y) && !(x === from.x && y === from.y && d > 0)) {
          const out: Location[] = []; let n = c;
          while (n !== k(from.x, from.y)) { out.push({ x: Math.floor(n / 1000), y: n % 1000 }); n = prev.get(n)!; }
          return out.reverse();
        }
        for (const [dx, dy] of DIRS) {
          const nx = x + dx; const ny = y + dy; if (nx < 0 || ny < 0) continue;
          const w = cost(nx, ny, x, y); if (!(w < Infinity)) continue;
          const nd = d + w; const nk = k(nx, ny);
          if (nd < (best.get(nk) ?? Infinity)) { best.set(nk, nd); prev.set(nk, c); (buckets[nd] ??= []).push(nk); }
        }
      }
    }
    return null;
  }

  townPath(to: Location, o: WalkOpts): Location[] | null {
    const town = this.town; const rec = town.record; const near = o.near ?? 0;
    const spots = new Map<number, number>();
    for (const l of rec.specialLocs) if (l.spec >= 0) spots.set(k(l.x, l.y), l.spec);
    const secret = this.session.secretDoorTerrains(); const bl = this.bset(); const r = rec.inTownRect;
    const afloat = this.party.inBoat >= 0; const bad = town.monsters.filter((m) => m.isAlive && !m.isFriendly && (afloat || this.shunned(m))).map((m) => m.curLoc);
    return this.dijkstra(this.party.townLoc, (x, y) => Math.max(Math.abs(x - to.x), Math.abs(y - to.y)) <= near && (near === 0 || !this.session.townIsBlocked({ x, y })), (x, y, fx, fy) => {
      if (!town.isOnMap(x, y)) return Infinity;
      const isTo = x === to.x && y === to.y;
      if (bl.has(k(x, y)) || this.forbid?.(x, y)) return Infinity;
      // Stepping off the active area leaves the town.
      if (!isTo && (x <= r.left || y <= r.top || x >= r.right || y >= r.bottom) && !(fx <= r.left || fy <= r.top || fx >= r.right || fy >= r.bottom)) return Infinity;
      const t = rec.terrain[x]![y]!; const ty = this.univ.terrainType(t);
      let w = 2; if (x !== fx && y !== fy) w = 2;
      const sp = spots.get(k(x, y));
      const way = sp !== undefined && this.wayThrough(rec as never, sp);
      if (ty.special === TerSpec.CHANGE_WHEN_STEP_ON || secret.has(t)) w += 2;
      else if (ty.special === TerSpec.UNLOCKABLE) { if (o.locked === false && !isTo) return Infinity; w += 60; }
      else if (this.party.inBoat >= 0 && ty.boatOver) { if (x !== fx && y !== fy) return Infinity; if (!this.univ.terrainType(this.ter(fx, fy)).boatOver) return Infinity; }
      else if (this.session.townIsBlocked({ x, y }) && !way) return isTo ? 2 : Infinity;
      if (ty.special === TerSpec.DAMAGING) { if (!o.lava) return Infinity; w += 4; } else if (ty.special === TerSpec.DANGEROUS) w += 60;
      if (sp !== undefined && !way && !isTo) { if (o.spots === false) return Infinity; w += town.isSpecialSpot(x, y) ? 40 : 0; }
      for (const f of [FieldType.BARRIER_FORCE, FieldType.BARRIER_CAGE]) if (town.hasField(x, y, f)) return Infinity;
      for (const f of [FieldType.BARRIER_FIRE, FieldType.WALL_FIRE, FieldType.WALL_FORCE, FieldType.WALL_ICE, FieldType.WALL_BLADES, FieldType.FIELD_QUICKFIRE, FieldType.CLOUD_SLEEP, FieldType.CLOUD_STINK]) if (town.hasField(x, y, f)) w += 200;
      for (const f of [FieldType.OBJECT_CRATE, FieldType.OBJECT_BARREL, FieldType.FIELD_WEB]) if (town.hasField(x, y, f)) w += 12;
      const m = town.monsterAt({ x, y }); if (m && !isTo) w += 20;
      for (const c of bad) if (dist(c, { x, y }) <= (afloat ? 4 : 9) && !isTo) w += afloat ? 10 : 60;
      return w;
    });
  }

  private outSpots: Map<number, [number, number, number]> | null = null;
  outPath(to: Location, o: WalkOpts): Location[] | null {
    if (!this.outSpots) {
      this.outSpots = new Map();
      this.scen.outdoors.forEach((col, sx) => col.forEach((s, sy) => s.specialLocs.forEach((l) => { if (l.spec >= 0) this.outSpots!.set(k(sx * 48 + l.x, sy * 48 + l.y), [sx, sy, l.spec]); })));
    }
    const near = o.near ?? 0; const bl = this.bset(); const fly = this.party.partyStatus[PartyStatus.FLIGHT]! > 0;
    return this.dijkstra(this.global, (x, y) => Math.max(Math.abs(x - to.x), Math.abs(y - to.y)) <= near, (x, y, fx, fy) => {
      const isTo = x === to.x && y === to.y; if (bl.has(k(x, y)) || this.forbid?.(x, y)) return Infinity;
      const t = this.ter(x, y); if (t < 0) return Infinity;
      const ty = this.univ.terrainType(t); const s = this.outSpots!.get(k(x, y));
      const way = s && this.wayThrough(this.scen.outdoors[s[0]]![s[1]]! as never, s[2]);
      let w = 2;
      if (this.party.inBoat >= 0 && ty.boatOver) { if (x !== fx && y !== fy) return Infinity; }
      else if (ty.blockage >= TerObstruct.BLOCK_MOVE && !way && !(fly && (ty.flyOver))) return isTo ? 2 : Infinity;
      if (ty.special === TerSpec.TOWN_ENTRANCE && !isTo) return Infinity;
      if (this.party.inHorse >= 0 && this.horsesBalk(t)) w += 40; // `go` gets down there
      if (ty.special === TerSpec.DAMAGING) { if (!o.lava) return Infinity; w += 4; } else if (ty.special === TerSpec.DANGEROUS) w += 30;
      if (s && !way && !isTo) { const sec = this.scen.outdoors[s[0]]![s[1]]!; void sec; if (o.spots === false) return Infinity; w += 30; }
      return w;
    });
  }

  /** One step to a neighbouring square (a door that opens gets a second try). */
  private horsesBalk(t: number): boolean { const ty = this.univ.terrainType(t); return ty.blockHorse || ty.special === TerSpec.DANGEROUS || ty.special === TerSpec.DAMAGING; }
  private async stepTo(p: Location): Promise<boolean> {
    if (this.outdoors && this.party.inHorse >= 0 && this.horsesBalk(this.ter(p.x, p.y))) await this.dismount();
    const from = this.at; const d = DIRS.find(([dx, dy]) => from.x + dx === p.x && from.y + dy === p.y);
    if (!d) throw new Stuck(`not beside (${p.x},${p.y}) from (${from.x},${from.y})`);
    this.stats.steps++;
    await this.hand.move(d[2]);
    await this.settle();
    return this.at.x !== from.x || this.at.y !== from.y;
  }

  hostiles(range = 12): Creature[] {
    if (!this.univ.town) return [];
    return this.town.monsters.filter((m) => m.isAlive && !m.isFriendly && dist(m.curLoc, this.fightAt()) <= range && this.session.partyCanSeeMonst(m) && !this.fragile(m) && !(this.leaveFrozen && this.frozen(m)) && (!this.outOfReach.has(m) || dist(m.curLoc, this.fightAt()) <= 2));
  }
  private fightAt(): Location { return isCombat(this.session.mode) ? this.univ.currentPc.combatPos : this.party.townLoc; }

  /** Squares no route may use, for this stretch of play. */
  forbid: ((x: number, y: number) => boolean) | null = null;
  /** Creatures to keep well away from: paths go round them, sweeps leave them. */
  shun: RegExp | null = null;
  /** Average level of those standing. */
  avg(): number { const l = this.party.pcs.filter((p) => p.mainStatus === MainStatus.ALIVE); return l.reduce((a, p) => a + p.level, 0) / Math.max(1, l.length); }
  /** Worth being fresh for. */
  tough(m: Creature): boolean { return m.mon.level > this.avg() * 1.6 + 2; }
  /** Not to be tried at all yet. */
  hopeless(m: Creature): boolean { return !this.brave && (m.mon.level > this.avg() * 4.2 + 3); }
  brave = false;
  private shunned(m: Creature): boolean { return !!this.shun?.test(m.getName()) || this.hopeless(m); }
  /** Creatures never to start a fight with, by name. */
  ignore: RegExp | null = null;
  /** Deal with whatever can be seen: fights, then patches the party up. */
  async alert(): Promise<boolean> {
    if (this.session.mode === GameMode.COMBAT) { await this.fight(); return true; }
    if (this.bail?.()) return false; // breaking off: don't start another
    if (this.outdoors || this.session.mode !== GameMode.TOWN || this.party.inBoat >= 0) return false; // no fighting afloat
    if (this.hostiles(9).some((m) => !(this.ignore?.test(m.getName())) && !(this.shunned(m) && dist(m.curLoc, this.party.townLoc) > 4) && (dist(m.curLoc, this.party.townLoc) <= 1 || this.reachable(m)))) { await this.fight(); return true; }
    return false;
  }
  private reachable(m: Creature): boolean {
    // Seen behind a window or over water, and nothing that shoots: leave it.
    const p = this.townPath(m.curLoc, {});
    return !!p && p.length <= 14;
  }

  /** Walk to a square (in town, or a whole-map square outdoors). */
  async go(x: number, y: number, o: WalkOpts = {}): Promise<boolean> {
    const mode0 = this.townNum; let retry = 0; let fails = 0; const tried = new Map<string, number>();
    for (let n = 0; n < (o.max ?? 1500); n++) {
      if (o.fight !== false && await this.alert()) { if (this.townNum !== mode0) return false; continue; }
      if (this.session.mode === GameMode.TALKING || this.session.mode === GameMode.SHOPPING) return false;
      const near = o.near ?? 0;
      if (Math.max(Math.abs(this.at.x - x), Math.abs(this.at.y - y)) <= near) return true;
      const p = this.path({ x, y }, o);
      // What was refused before (a crowded corridor, say) may have cleared since.
      if ((!p || !p.length) && this.bset().size && retry++ < 4) { this.bset().clear(); for (let i = 0; i < 3; i++) await this.pauseOnce(); continue; }
      if (!p || !p.length) throw new Stuck(`no way to (${x},${y}) from (${this.at.x},${this.at.y}) in ${this.townNum}`);
      if (!this.outdoors && p.length > 3) await this.keepLight();
      const nxt = p[0]!; const before = this.out.length; const ter = this.ter(nxt.x, nxt.y); const fr = this.at;
      const ok = await this.stepTo(nxt);
      if (this.session.mode === GameMode.COMBAT) { await this.fight(); if (this.townNum !== mode0) return false; continue; }
      if (this.townNum !== mode0) return x === nxt.x && y === nxt.y;
      if (ok && this.at.x === nxt.x && this.at.y === nxt.y) { continue; }
      if (ok && Math.max(Math.abs(this.at.x - fr.x), Math.abs(this.at.y - fr.y)) > 2) { this.say(`  moved to (${this.at.x},${this.at.y})`); return false; }
      if (!ok) {
        if (this.ter(nxt.x, nxt.y) !== ter) continue;
        if (x === nxt.x && y === nxt.y && (this.out.length > before)) return false;
        const key = `${nxt.x},${nxt.y}`; const c = (tried.get(key) ?? 0) + 1; tried.set(key, c);
        const m = !this.outdoors && this.town.monsterAt(nxt);
        if (m && this.leaveFrozen && this.frozen(m) && c >= 2) { this.leaveFrozen = false; try { await this.fight(); } finally { this.leaveFrozen = true; } continue; }
        if (m) { if (c < 4) { await this.hand.pause(); await this.settle(); continue; } }
        else if (c < 5) { if (c > 1) { await this.hand.pause(); await this.settle(); } continue; }
        if (!m) { if (x === nxt.x && y === nxt.y) throw new Stuck(`(${x},${y}) won't let the party in: ${this.full.slice(-2).join(' / ')}`); this.bset().add(k(nxt.x, nxt.y)); }
        else { this.bset().add(k(nxt.x, nxt.y)); const s = this.bset(); setImmediate(() => s.delete(k(nxt.x, nxt.y))); }
        if (++fails > 60) throw new Stuck(`keeps being refused on the way to (${x},${y}): ${this.full.slice(-3).join(' / ')}`);
      }
    }
    throw new Stuck(`gave up walking to (${x},${y}) at (${this.at.x},${this.at.y})`);
  }
  /** Give this attempt up. */
  fail(why: string): never { throw new Stuck(why); }
  unblock(): void { this.blocked.clear(); }

  /** Arrow keys, exactly. */
  async keys(s: string): Promise<void> {
    for (const w of s.trim().split(/\s+/)) {
      const m = /^(NE|NW|SE|SW|N|S|E|W)(\d*)$/i.exec(w); if (!m) throw new Error(`bad key ${w}`);
      for (let i = 0; i < Number(m[2] || 1); i++) { await this.hand.move(Direction[m[1]!.toUpperCase() as 'N']); await this.settle(); if (this.session.mode === GameMode.COMBAT) await this.fight(); }
    }
  }

  /** Afloat outdoors: sail to (x, y) without ever setting foot ashore. Boats don't move diagonally. */
  async sail(x: number, y: number): Promise<void> {
    if (this.party.inBoat < 0) this.fail('not in a boat');
    const wet = (a: number, b: number) => { const t = this.ter(a, b); return t >= 0 && this.univ.terrainType(t).boatOver; };
    for (let n = 0; n < 600 && (this.at.x !== x || this.at.y !== y); n++) {
      const p = this.dijkstra(this.at, (a, b) => a === x && b === y, (a, b, fx, fy) => (a !== fx && b !== fy) || !wet(a, b) ? Infinity : 1);
      if (!p?.length) this.fail(`no water to (${x},${y}) from (${this.at.x},${this.at.y})`);
      const d = DIRS.find(([dx, dy]) => this.at.x + dx === p![0]!.x && this.at.y + dy === p![0]!.y)!;
      await this.hand.move(d[2]); await this.settle(); if (this.session.mode === GameMode.COMBAT) await this.fight(); if (!this.outdoors) return;
    }
  }

  private async keepLight(want = 50): Promise<void> {
    if (this.town.record.lightingType === 0 || (this.party.lightLevel ?? 0) > want) return;
    // Where the dark eats the light, lighting it again is strength thrown away.
    if (this.full.slice(-400).some((l) => /light is drained/.test(l))) return;
    const i = this.party.pcs.findIndex((pc) => pcCanCastSpell(this.session, pc, Spell.LIGHT_LONG));
    const sp = i >= 0 ? Spell.LIGHT_LONG : Spell.LIGHT;
    const j = i >= 0 ? i : this.party.pcs.findIndex((pc) => pcCanCastSpell(this.session, pc, Spell.LIGHT));
    if (j >= 0) await this.cast(j, sp);
  }

  /** Where the town on the map is, as a whole-map square. */
  entrances(town: number): Location[] {
    const r: Location[] = [];
    this.scen.outdoors.forEach((col, sx) => col.forEach((s, sy) => s.cityLocs.forEach((c) => { if (c.spec === town && this.scen.terTypes[s.terrain[c.x]![c.y]!]!.special === TerSpec.TOWN_ENTRANCE) r.push({ x: sx * 48 + c.x, y: sy * 48 + c.y }); })));
    // Town 0 is also the converter's (and E3's) default for stray exits half the world away (suspected bug #10).
    return town === 0 ? r.filter((e) => e.y === 465) : r;
  }
  /** Walk outdoors to a town and in. */
  async toTown(town: number, o: WalkOpts = {}): Promise<void> {
    if (this.townNum === town) return;
    if (!this.outdoors) await this.leave();
    const es = this.entrances(town).map((e) => ({ e, p: this.path(e, o) })).filter((v) => v.p).sort((a, b) => a.p!.length - b.p!.length);
    if (!es.length) throw new Stuck(`no way on foot to town ${town} from (${this.at.x},${this.at.y}); entrances ${JSON.stringify(this.entrances(town))}`);
    const { e, p } = es[0]!;
    if (p!.length > 20) await this.mount();
    // The horses wait outside: ride up beside the gate and get down.
    for (let i = 0; i < 30 && this.outdoors && this.party.inHorse >= 0; i++) { if (Math.max(Math.abs(this.at.x - e.x), Math.abs(this.at.y - e.y)) <= 2) { await this.dismount(); break; } await this.careOutdoors(); await this.mount(); await this.go(e.x, e.y, { ...o, near: 1 }); }
    for (let i = 0; i < 30 && this.outdoors; i++) { await this.careOutdoors(); await this.go(e.x, e.y, o); }
    // A town that has come down in the world since is another record of the same name.
    if (this.townNum !== town && this.scen.towns[this.townNum]?.name !== this.scen.towns[town]?.name) throw new Stuck(`meant town ${town}, got ${this.townNum}`);
    this.say(`> in ${this.town.record.name} (${town}) at (${this.at.x},${this.at.y}), day ${this.day}`);
  }
  /** Get on the party's own horses, if they stand within `within` steps out here. Riding halves the time a journey takes. */
  async mount(within = 15): Promise<boolean> {
    if (!this.outdoors || this.party.inHorse >= 0 || this.party.inBoat >= 0) return this.party.inHorse >= 0;
    for (const h of this.party.horses) {
      if (!h.exists || h.property || h.whichTown < 200) continue;
      const at = { x: h.sector.x * 48 + h.loc.x, y: h.sector.y * 48 + h.loc.y }; const p = this.path(at); if (!p || p.length > within) continue;
      if (!p.length) { const q = DIRS.map(([x, y]) => ({ x: at.x + x, y: at.y + y })).find((c) => this.path(c)?.length === 1); if (q) await this.go(q.x, q.y); }
      await this.go(at.x, at.y); if (this.party.inHorse >= 0) { this.say('  mounted'); return true; }
    }
    return false;
  }
  /**
   * Go unseen: Stealth kept up, keeping clear of the creatures, and no fight
   * sought. Fights only what stands next to the party.
   */
  async sneak(x: number, y: number, o: Omit<WalkOpts, 'avoid'> & { avoid?: RegExp; least?: number; near2?: number } = {}): Promise<boolean> {
    const shun0 = this.shun; if (o.avoid) this.shun = o.avoid; const t = this.townNum;
    try {
      let was = ''; let stuck = 0;
      for (let n = 0; n < 600 && this.townNum === t; n++) {
        if (this.at.x === x && this.at.y === y) return true;
        const here = `${this.at.x},${this.at.y}`; stuck = here === was ? stuck + 1 : 0; was = here;
        if (stuck >= 3 && this.leaveFrozen && this.town.monsters.some((m) => m.isAlive && !m.isFriendly && dist(m.curLoc, this.at) <= 1)) { this.leaveFrozen = false; try { await this.fight(); } finally { this.leaveFrozen = true; } stuck = 0; continue; }
        if ((this.party.partyStatus[PartyStatus.STEALTH] ?? 0) <= (o.least ?? 2)) {
          const by = this.party.pcs.findIndex((p) => pcCanCastSpell(this.session, p, Spell.STEALTH)); if (by >= 0) await this.cast(by, Spell.STEALTH); // dry: on without it
        }
        if (this.hostiles(o.near2 ?? 3).some((m) => m.active === CreatureStatus.ALERTED)) { await this.fight(); continue; }
        try { await this.go(x, y, { near: o.near, spots: o.spots, locked: o.locked, fight: false, max: 1 }); } catch (e) { if (!(e instanceof Stuck) || !/gave up/.test(e.message)) throw e; }
      }
      return this.townNum !== t;
    } finally { this.shun = shun0; }
  }
  async dismount(): Promise<void> { if (this.party.inHorse >= 0) { await this.hand.pause(); await this.settle(); } }
  /** Walk to the town's edge and out, by the nearest way (or toward `side`). */
  async leave(side?: 'n' | 's' | 'e' | 'w'): Promise<void> {
    if (this.outdoors) return;
    const r = this.town.record.inTownRect; const t0 = this.townNum;
    for (let tries = 0; tries < 12 && this.townNum === t0; tries++) {
      if (await this.alert()) continue;
      const goal = (x: number, y: number) => (((!side || side === 'w') && x <= r.left) || ((!side || side === 'n') && y <= r.top) || ((!side || side === 'e') && x >= r.right) || ((!side || side === 's') && y >= r.bottom)) && this.town.isOnMap(x, y);
      let bestP: Location[] | null = null;
      const cand: Location[] = [];
      for (let i = 0; i < this.town.record.maxDim; i++) for (const p of [{ x: r.left, y: i }, { x: r.right, y: i }, { x: i, y: r.top }, { x: i, y: r.bottom }]) if (goal(p.x, p.y) && !this.session.townIsBlocked(p)) cand.push(p);
      for (const c of cand.sort((a, b) => dist(a, this.at) - dist(b, this.at)).slice(0, 24)) { const p = this.townPath(c, {}); if (p && (!bestP || p.length < bestP.length)) bestP = p; }
      if (!bestP) for (const c of cand) { const p = this.townPath(c, {}); if (p && (!bestP || p.length < bestP.length)) bestP = p; }
      if (!bestP) throw new Stuck(`no way out of town ${t0}`);
      const e = bestP[bestP.length - 1]!; await this.go(e.x, e.y);
    }
    if (this.townNum === t0) throw new Stuck(`could not leave ${t0}`);
  }

  // ---------------------------------------------------------------- doors
  private async openLocked(where: Location): Promise<void> {
    const picker = this.best((p) => (p.items.some((it, i) => it.variety === ItemType.TOOL && p.equip[i] && /pick/i.test(it.fullName)) ? 100 : 0) + p.skill(Skill.LOCKPICKING) * 2 + 1);
    const t = this.ter(where.x, where.y); const shut = () => this.ter(where.x, where.y) === t;
    const pk = this.party.pcs[picker]!;
    if (pk.items.some((it, i) => /pick/i.test(it.fullName) && pk.equip[i])) for (let i = 0; i < 8 && shut(); i++) this.hand.pickLock(where, picker);
    for (let n = 0; n < 6 && shut(); n++) {
      const i = this.party.pcs.findIndex((pc) => pcCanCastSpell(this.session, pc, Spell.UNLOCK)); if (i < 0) break;
      await this.cast(i, Spell.UNLOCK, where);
    }
    const strong = this.best((p) => p.skill(Skill.STRENGTH) + (p.curHealth > 20 ? 5 : 0));
    for (let i = 0; i < 10 && shut() && this.party.pcs[strong]!.curHealth > 15; i++) await this.hand.bashDoor(where, strong);
    this.say(`  locked door (${where.x},${where.y}): ${shut() ? `STAYED SHUT (${this.full.slice(-1)[0]?.trim()})` : 'opened'}`);
  }
  best(f: (p: Player) => number): number {
    let b = -1; let bv = -Infinity; this.party.pcs.forEach((p, i) => { if (p.mainStatus !== MainStatus.ALIVE) return; const v = f(p); if (v > bv) { bv = v; b = i; } }); return b;
  }

  /** Where the converter's spot `id` is in this town. */
  spot(id: number, town = this.townNum): Location {
    this.spots ??= (JSON.parse(readFileSync(fileURLToPath(new URL('../public/scenarios/exile3/debug.json', import.meta.url)), 'utf8')) as { towns: Record<string, { id: number; x: number; y: number }[]> }).towns;
    const s = this.spots[town]?.filter((v) => v.id === id) ?? []; if (!s.length) throw new Stuck(`no spot ${id} in town ${town}`);
    return s.sort((a, b) => dist(a, this.at) - dist(b, this.at))[0]!;
  }
  private spots: Record<string, { id: number; x: number; y: number }[]> | null = null;
  /** Walk onto a spot, with the answers for what it asks. */
  async goSpot(id: number, ...answers: (string | RegExp | number)[]): Promise<void> {
    const p = this.spot(id); this.answers = []; this.answer(...answers);
    try { await this.go(p.x, p.y); } catch (e) {
      // A box, a bookshelf or a pedestal is searched from beside it, not walked onto.
      if (!(e instanceof Stuck) || !/won't let/.test(e.message)) throw e; await this.look(p.x, p.y); if (this.answers.length === answers.length && answers.length) await this.use(p.x, p.y);
    }
    this.clearAnswers();
  }

  // ----------------------------------------------------- looking and using
  async look(x: number, y: number): Promise<void> {
    await this.go(x, y, { near: 1 });
    const mark = this.full.length; const items = await this.hand.adjTownLook({ x, y }) as Item[] | null; await this.settle();
    if (items?.length) {
      this.say(`  found in (${x},${y}): ${items.map((i) => i.ident ? i.fullName : `?${i.name}`).join(', ')}`);
      const clean = items.filter((i) => !i.property && (i.value >= 5 || this.want?.test(i.fullName) || /Crossbow|Halberd|Plate|Ring/.test(i.fullName) || i.variety === ItemType.GOLD || i.variety === ItemType.FOOD || this.worth({ ...i, contained: false }))); for (const it of clean) this.take(it);
      await this.hand.afterPartyTurn(); await this.settle();
    }
    const news = this.newsFrom(mark); if (news.length) this.say(`  look(${x},${y}): ${news.slice(0, 4).join(' / ').trim()}`);
  }
  /** Search several squares, shrugging at the ones that can't be reached. */
  async lookAll(...at: [number, number][]): Promise<void> {
    for (const [x, y] of at) await this.maybe(() => this.look(x, y));
  }
  /** Something worth trying but not worth failing over. */
  async maybe(f: () => Promise<unknown>): Promise<boolean> {
    try { await f(); return true; } catch (e) { if (!(e instanceof Stuck)) throw e; this.say(`  (skipped: ${e.message.slice(0, 160)})`); return false; }
  }
  async use(x: number, y: number): Promise<void> {
    await this.go(x, y, { near: 1 }); const mark = this.full.length;
    await this.hand.handleUseSpace({ x, y }); await this.settle();
    const news = this.newsFrom(mark); if (news.length) this.say(`  use(${x},${y}): ${news.slice(0, 4).join(' / ').trim()}`);
  }

  // ---------------------------------------------------------------- talking
  find(who: string | number): Creature {
    const re = typeof who === 'string' ? new RegExp(who, 'i') : null;
    const c = this.town.monsters.filter((m) => m.isAlive && (re ? re.test(this.title(m)) || re.test(m.getName()) : m.personality === who));
    if (!c.length) throw new Stuck(`nobody called ${who} in ${this.townNum}: ${this.who()}`);
    return c.sort((a, b) => dist(a.curLoc, this.at) - dist(b.curLoc, this.at))[0]!;
  }
  /** Walk up to someone and open a conversation. */
  async hail(who: string | number): Promise<Creature> {
    const m = this.find(who); this.clearAnswersIfStale();
    for (let t = 0; t < 12; t++) {
      for (let i = 0; i < 300; i++) {
        await this.alert();
        if (dist(this.at, m.curLoc) <= (t < 4 ? 3 : 1) && this.session.canSeeLight(this.at, m.curLoc) < 4) break;
        const p = [1, 2, 3].map((near) => this.townPath(m.curLoc, { near })).find((v) => v);
        if (!p) throw new Stuck(`no way to ${who} at (${m.curLoc.x},${m.curLoc.y})`);
        if (!p.length) break;
        if (!(await this.stepTo(p[0]!)) && i % 5 === 4) { await this.hand.pause(); await this.settle(); }
      }
      await this.hand.talkTo(m.curLoc); await this.settle();
      if (this.session.talk) return m;
      if (/hostile|No response|Talk:/.test(this.full.slice(-3).join(' '))) break;
      await this.hand.pause(); await this.settle();
    }
    throw new Stuck(`${who} won't talk: ${this.full.slice(-3).join(' / ')}`);
  }
  private clearAnswersIfStale(): void { /* answers queued for a talk are meant for it */ }
  /** Ask each word in turn. Leaves the conversation open if a shop or trainer opened. */
  async talk(who: string | number, ...words: string[]): Promise<string[]> {
    const m = await this.hail(who); const got: string[] = [];
    const t0 = this.session.talk; this.say(`> talk ${this.title(m) || m.getName()}: ${[t0?.str1, t0?.str2].filter(Boolean).join(' ').slice(0, 260)}`);
    await this.ask(...words).then((r) => got.push(...r));
    this.bye(); await this.settle();
    return got;
  }
  async ask(...words: string[]): Promise<string[]> {
    const got: string[] = [];
    for (const w of words) {
      if (!this.session.talk) { this.say(`  (conversation over before "${w}")`); break; }
      this.texts.unshift(w); await this.hand.chooseTalkNode(TalkAction.ASK); await this.settle();
      const t = this.session.talk as GameSession['talk']; const r = t ? [t.str1, t.str2].filter(Boolean).join(' ') : '(ended)';
      got.push(r); if (!this.quiet) this.say(`  ${w}: ${r.slice(0, 600)}`);
      if (this.session.shop) this.say(`  shop ${this.session.shop.name}: ${this.shopList()}`);
      if (this.session.shop) break;
    }
    return got;
  }
  bye(): void {
    if (this.session.shop) this.hand.endShopMode();
    if (this.session.talk) this.hand.endTalkMode();
    if (this.session.itemShop) this.hand.closeItemShop();
  }

  // ---------------------------------------------------------------- shopping
  shopList(): string {
    const s = this.session.shop; if (!s) return '';
    return s.visible.map((i) => { const e = s.shop.getItem(i); return `${e.item.fullName}=${s.cost(e)}`; }).join(', ');
  }
  /** Buy from the open shop, for a PC. */
  async buy(name: string | RegExp, pc: number, n = 1): Promise<number> {
    const s = this.session.shop; if (!s) throw new Stuck('no shop open');
    const re = typeof name === 'string' ? new RegExp(name, 'i') : name; let got = 0;
    this.hand.shopFor(pc);
    for (let j = 0; j < n && this.session.shop; j++) {
      const st = this.session.shop; const i = st.visible.find((v) => re.test(st.shop.getItem(v).item.fullName));
      if (i === undefined) { if (!got) this.say(`  not sold: ${name}`); break; }
      const g = this.party.gold; const mark = this.full.length; await this.hand.buyShopItem(i); await this.settle();
      if (this.party.gold === g) { this.say(`  couldn't buy ${name}: ${this.full.slice(mark).join(' ').trim()}`); break; }
      got++;
    }
    if (got) this.say(`  bought ${got} ${name} for ${this.party.pcs[pc]!.name}, gold now ${this.party.gold}`);
    return got;
  }
  /** With a buyer's conversation open in sell mode, sell what nobody needs. */
  sellJunk(keep: RegExp = /$^/): number {
    const s = this.session.itemShop; if (!s) throw new Stuck('nobody is buying'); const g = this.party.gold; const sold: string[] = [];
    this.party.pcs.forEach((pc, p) => {
      for (let i = 23; i >= 0; i--) {
        const it = pc.items[i]!; if (!it.variety || pc.equip[i] || keep.test(it.fullName) || this.useful(it)) continue;
        if (specPrice(s, pc, i) === null) continue;
        sold.push(it.fullName); this.hand.itemShop(p, i);
      }
    });
    if (sold.length) this.say(`  sold ${sold.length} (${[...new Set(sold)].join(', ').slice(0, 300)}) for ${this.party.gold - g}, gold ${this.party.gold}`);
    return this.party.gold - g;
  }
  useful(it: Item): boolean {
    if (/^(iron|steel|magic) bolts/i.test(it.fullName)) return true;
    if (/skill ring|charm|bolts|paralysis|doom|choking|poison|cursed|strength p|scroll: flame|slow|sapphire|diamond|ruby|emerald|\bgem|iron bar|torch|necklace$|goblet|gold bar|silver/i.test(it.fullName)) return false;
    return [ItemType.POTION, ItemType.SCROLL, ItemType.WAND, ItemType.SPECIAL, ItemType.QUEST, ItemType.ARROW, ItemType.BOLTS, ItemType.NON_USE_OBJECT, ItemType.FOOD].includes(it.variety) || /pick|balm|key|amulet|horn|orb\b|herb/i.test(it.fullName);
  }
  identifyAll(max = 100): number {
    const s = this.session.itemShop; if (!s || s.mode !== ItemShopMode.IDENTIFY) throw new Stuck('nobody is identifying'); let n = 0;
    this.party.pcs.forEach((pc, p) => { for (let i = 0; i < 24; i++) if (pc.items[i]!.variety && !pc.items[i]!.ident && s.cost <= max && this.party.gold > s.cost) { this.hand.itemShop(p, i); n++; } });
    return n;
  }
  /** At an open trainer: spend a PC's points down a wish list, as the training screen would. */
  train(pc: number, wish: [Skill, number][]): void {
    if (!this.canTrain) throw new Stuck('no trainer'); const st = new SpendXp(this.univ, pc, XpMode.TRAIN); const got: string[] = [];
    const list: Skill[] = [];
    for (const [sk, to] of wish) while (st.cur(sk) < to && st.canChange(sk, true)) { st.click(`${SKILL_IDS[sk]}-p`); list.push(sk); got.push(Skill[sk]!); }
    if (got.length) { this.hand.train(pc, list); const c = new Map<string, number>(); got.forEach((g) => c.set(g, (c.get(g) ?? 0) + 1)); this.say(`  trained ${this.party.pcs[pc]!.name}: ${[...c].map(([a, b]) => `${a}+${b}`).join(' ')}; gold ${this.party.gold} skp ${this.party.pcs[pc]!.skillPts}`); }
  }
  /** Spend everyone's points the usual way: blades hit and live, casters think and last. */
  trainAll(keepGold = 0): void {
    const pcs = this.party.pcs; const order = [5, 3, 4, 0, 1, 2];
    for (const i of order) {
      const p = pcs[i]!; if (p.mainStatus !== MainStatus.ALIVE || !p.skillPts || this.party.gold <= keepGold) continue; const L = p.level; const t = Math.trunc;
      const S = Skill;
      if (i <= 2) {
        const w = i === 0 ? S.EDGED_WEAPONS : i === 1 ? S.POLE_WEAPONS : S.ARCHERY;
        this.train(i, [[w, Math.min(20, 6 + t(L / 2))], [S.MAX_HP, 16 + L * 8], [S.DEXTERITY, Math.min(20, 8 + t(L / 2))], [i === 2 ? S.DEXTERITY : S.STRENGTH, Math.min(20, 8 + t(L / 2))], [S.DEFENSE, t(L / 3)], [S.DEXTERITY, 6 + t(L / 4)], [S.MAX_HP, 22 + L * 11]]);
      } else {
        // Two levels of priesthood bring the mages Wound, the one spell nothing resists.
        if (i !== 5 && L >= 40 && (p.skills[S.PRIEST_SPELLS] ?? 0) < 2) { if (p.skillPts >= 5 && this.party.gold > 300) this.train(i, [[S.PRIEST_SPELLS, 2]]); if ((p.skills[S.PRIEST_SPELLS] ?? 0) < 2) continue; }
        { const k = i === 5 ? S.PRIEST_SPELLS : S.MAGE_SPELLS; const want = Math.min(7, t(L / 2)); if (L >= 9 && (p.skills[k] ?? 0) < want && this.party.gold > 300) { if (p.skillPts < 6) continue; this.train(i, [[k, want]]); } }
        this.train(i, [[S.MAX_HP, 14 + L * (L > 20 ? 3 : 5)], [S.INTELLIGENCE, Math.min(20, 6 + t(L / 2))], [S.MAX_SP, 18 + L * 4]]);
        const m = i === 5 ? S.PRIEST_SPELLS : S.MAGE_SPELLS; const goal = Math.min(7, 2 + t((L + 1) / 2));
        if ((p.skills[m] ?? 0) < goal && (this.party.gold > 600 || p.skillPts < 12)) { if (this.party.gold > 600) this.train(i, [[m, goal]]); if ((p.skills[m] ?? 0) < goal && L > 2) continue; }
        this.train(i, [[S.INTELLIGENCE, Math.min(20, 6 + L)], [S.MAX_SP, 26 + L * 5], [S.MAX_HP, 12 + L * 8]]);
      }
    }
  }
  /** Ask a talker to identify what's unknown, cheaply enough to be worth it. */
  async identify(who: string | number, word = 'identify'): Promise<void> {
    await this.hail(who); await this.ask(word); const n = this.session.itemShop ? this.identifyAll() : 0; this.bye(); await this.settle(); this.say(`  identified ${n}; gold ${this.party.gold}`); await this.outfit();
  }
  async sellTo(who: string | number, word = 'sell', keep?: RegExp): Promise<void> {
    await this.hail(who); const q = this.quiet; this.quiet = true; await this.ask(word); this.quiet = q; if (this.session.itemShop) this.sellJunk(keep); this.bye(); await this.settle();
  }
  async trainWith(who: string | number, word = 'train', keepGold = 0): Promise<void> {
    await this.hail(who); this.canTrain = false; await this.ask(word); this.bye(); await this.settle(); if (this.canTrain) this.trainAll(keepGold);
  }
  /** Back to Fort Emergence from the surface: know what was found, learn, eat. */
  async home(): Promise<void> {
    await this.toTown(21); const q = this.quiet; this.quiet = true;
    if (this.party.pcs.some((p) => p.items.some((i) => i.variety && !i.ident))) await this.identify('Habecker');
    await this.trainWith('Yanmitho'); await this.talk('Elisa', 'rations'); this.quiet = q; this.say(this.status());
  }
  /** The same round of chores in any town that has the people for it. */
  async chores(o: { id?: string; sell?: string[]; train?: string; food?: [string, string, string]; keep?: number }): Promise<void> {
    const q = this.quiet; this.quiet = true;
    if (o.id && this.party.pcs.some((p) => p.items.some((i) => i.variety && !i.ident))) await this.maybe(() => this.identify(o.id!, 'iden'));
    for (const s of o.sell ?? []) await this.maybe(() => this.sellTo(s));
    if (o.train) await this.maybe(() => this.trainWith(o.train!, 'train', o.keep ?? 0));
    if (o.food && this.party.food < 130) await this.maybe(async () => { await this.hail(o.food![0]); await this.ask(o.food![1]); await this.buy(o.food![2], 0, Math.ceil((130 - this.party.food) / 8)); this.bye(); });
    this.quiet = q; this.say(this.status());
  }

  // ------------------------------------------------------------------ items
  /** Hand a floor or chest item to whoever should carry it. */
  take(it: Item): boolean {
    const order = this.party.pcs.map((p, i) => ({ i, room: maxWeight(p) - curWeight(p), slots: p.items.filter((x) => !x.variety).length, a: p.mainStatus === MainStatus.ALIVE }))
      .filter((o) => o.a && o.slots > 0 && o.room >= (it.weight ?? 0) + 10).sort((a, b) => b.room - a.room);
    if (isCombat(this.session.mode)) return !!this.grab(it, this.univ.curPc);
    if (!order.length && it.variety !== ItemType.GOLD && it.variety !== ItemType.FOOD) return false;
    this.grab(it, order[0]?.i ?? this.firstAlive()); return true;
  }
  worth(it: Item): boolean {
    if (!it.variety || it.property || it.contained) return false;
    if (it.variety === ItemType.GOLD || it.variety === ItemType.FOOD || it.variety === ItemType.SPECIAL || it.variety === ItemType.QUEST) return true;
    return it.value * Math.max(1, it.charges) >= this.lootMin || it.magic || /horn|herb|root|mold|graymold|comfrey|wormgrass|holly|mandrake|nettle|asptongue/i.test(it.fullName);
  }
  /** Collect what's worth having within `range` squares' walk. */
  async loot(range = 10): Promise<void> {
    const got: string[] = [];
    for (let n = 0; n < 30; n++) {
      if (this.outdoors) break;
      const at = this.at; const { items } = this.hand.reach(at) as { items: Item[] };
      const want = items.filter((i) => this.worth(i));
      let took = 0; for (const it of want) { const nm = it.fullName; const ch = it.charges; if (this.take(it)) { took++; got.push(it.ident || ch > 1 ? nm : nm); } }
      if (items.length && took) { await this.hand.afterPartyTurn(); await this.settle(); if (this.hostiles(8).length) { await this.alert(); } }
      const next = this.town.items.filter((i) => this.worth(i) && !this.skipItem.has(i) && dist(i.itemLoc, this.at) <= range)
        .map((i) => ({ i, p: this.townPath(i.itemLoc, { near: 1, spots: false, locked: false }) })).filter((v) => v.p && v.p.length <= range * 2).sort((a, b) => a.p!.length - b.p!.length)[0];
      if (!next) break;
      if (!next.p!.length) { this.skipItem.add(next.i); continue; }
      const t = this.townNum; if (!(await this.maybe(() => this.go(next.i.itemLoc.x, next.i.itemLoc.y, { near: 1, spots: false, locked: false })))) this.skipItem.add(next.i); if (this.townNum !== t) break;
      if (dist(next.i.itemLoc, this.at) <= 1 && took === 0) this.skipItemTry(next.i);
    }
    if (got.length) this.say(`  loot: ${got.join(', ').slice(0, 300)}`);
  }
  private skipItem = new Set<Item>(); private tries = new Map<Item, number>();
  private skipItemTry(i: Item): void { const c = (this.tries.get(i) ?? 0) + 1; this.tries.set(i, c); if (c > 2) this.skipItem.add(i); }

  /** Give item slot `i` of `from` to `to`, out of combat. */
  give(from: number, i: number, to: number): boolean {
    const a = this.party.pcs[from]!; const b = this.party.pcs[to]!; const it = a.items[i]!; if (!it.variety) return false;
    if (a.equip[i]) { this.hand.toggleEquip(from, i); if (a.equip[i]) return false; }
    void b; return this.hand.give(from, i, to) as boolean;
  }
  /** Leave everything matching on the floor: dead weight (in a town, or for good outdoors). */
  async drop(re: RegExp): Promise<void> {
    for (let pc = 0; pc < 6; pc++) for (let i = this.party.pcs[pc]!.items.length - 1; i >= 0; i--) { const it = this.party.pcs[pc]!.items[i]!; if (it.variety && !this.party.pcs[pc]!.equip[i] && re.test(it.fullName)) { await this.hand.drop(pc, i); await this.settle(); } }
  }
  private casts(p: Player): boolean { return p.skill(Skill.MAGE_SPELLS) + p.skill(Skill.PRIEST_SPELLS) >= 2; }

  armourScore(it: Item): number { return it.itemLevel * 1 + it.bonus * 1.5 + it.protection * 1.2 + (it.magic ? 0.5 : 0); }
  weaponScore(p: Player, it: Item): number {
    const sk = it.weapType >= 3 && it.weapType <= 5 ? p.skill(it.weapType as Skill) : 0;
    return (it.itemLevel / 2 + it.bonus * 1.7 + 1) * (0.5 + Math.min(1, sk * 0.1));
  }
  /** Swap better gear around the party: fighters first, casters only what doesn't encumber. */
  async outfit(): Promise<void> {
    const changed: string[] = []; const order = [0, 1, 2, 5, 4, 3].filter((i) => this.party.pcs[i]!.mainStatus === MainStatus.ALIVE);
    const wear = [ItemType.ARMOR, ItemType.HELM, ItemType.GLOVES, ItemType.SHIELD, ItemType.BOOTS];
    const isShield = (v: ItemType) => v === ItemType.SHIELD || v === ItemType.SHIELD_2;
    for (const me of order) {
      const pc = this.party.pcs[me]!; const caster = this.casts(pc);
      // A weapon first.
      const cur = pc.items.findIndex((it, i) => pc.equip[i] && (it.variety === ItemType.ONE_HANDED || it.variety === ItemType.TWO_HANDED));
      let best = { v: cur >= 0 ? this.weaponScore(pc, pc.items[cur]!) : 0, o: me, i: cur };
      this.party.pcs.forEach((o, oi) => o.items.forEach((it, i) => {
        if ((o.equip[i] && oi !== me && order.indexOf(oi) < order.indexOf(me)) || it.cursed) return;
        if (it.variety !== ItemType.ONE_HANDED && !(it.variety === ItemType.TWO_HANDED && !caster && me !== 2 && (pc.skill(Skill.POLE_WEAPONS) > 2 || me === 1))) return;
        const v = this.weaponScore(pc, it); if (v > best.v + 0.15) best = { v, o: oi, i };
      }));
      if (best.i !== cur || best.o !== me) this.swapIn(me, best.o, best.i, cur, changed);
      for (const slot of wear) {
        const same = (v: ItemType) => slot === ItemType.SHIELD ? isShield(v) : v === slot;
        const two = pc.items.some((it, i) => pc.equip[i] && it.variety === ItemType.TWO_HANDED); if (slot === ItemType.SHIELD && two) continue;
        const c = pc.items.findIndex((it, i) => pc.equip[i] && same(it.variety));
        let b = { v: c >= 0 ? this.armourScore(pc.items[c]!) : 0, o: me, i: c };
        const enc = pc.items.reduce((a, it, i) => a + (pc.equip[i] && i !== c ? it.awkward : 0), 0);
        this.party.pcs.forEach((o, oi) => o.items.forEach((it, i) => {
          if ((o.equip[i] && oi !== me && order.indexOf(oi) < order.indexOf(me)) || it.cursed || !same(it.variety)) return;
          if (caster ? enc + it.awkward > 1 : it.awkward > 4) return;
          if (c >= 0 && it.fullName === pc.items[c]!.fullName) return; const v = this.armourScore(it); if (v > b.v + 0.1) b = { v, o: oi, i };
        }));
        if (b.i !== c || b.o !== me) this.swapIn(me, b.o, b.i, c, changed);
      }
    }
    // Rings and necklaces: whatever is magic, on whoever has a finger free, casters first.
    for (const v of [ItemType.RING, ItemType.NECKLACE]) this.party.pcs.forEach((o, oi) => o.items.slice().forEach((it) => {
      if (it.variety !== v || it.cursed || /skill ring/i.test(it.fullName)) return; const i = o.items.indexOf(it); if (i < 0 || o.equip[i] || !it.ident) return;
      const to = [3, 5, 4, 0, 1, 2].find((m) => this.party.pcs[m]!.mainStatus === MainStatus.ALIVE && this.party.pcs[m]!.items.filter((x, j) => this.party.pcs[m]!.equip[j] && x.variety === v).length < (v === ItemType.RING ? 2 : 1)); if (to === undefined) return;
      if (to !== oi && !this.give(oi, i, to)) return; const j = this.party.pcs[to]!.items.findIndex((x, n) => x.fullName === it.fullName && !this.party.pcs[to]!.equip[n]); if (j >= 0) { this.hand.toggleEquip(to, j); if (this.party.pcs[to]!.equip[j]) changed.push(`${this.party.pcs[to]!.name}:${it.fullName}`); }
    }));
    // The picks go to whoever can use them, and are held ready.
    { const has = this.hasItem(/lockpick/i); if (has) { let [p, i] = has; if (p !== 2 && this.give(p, i, 2)) { p = 2; i = this.party.pcs[2]!.items.findIndex((x) => /lockpick/i.test(x.fullName)); } if (i >= 0 && !this.party.pcs[p]!.equip[i]) this.hand.toggleEquip(p, i); } }
    // Ammunition to the archer, and worn.
    const arch = this.party.pcs[2]!;
    this.party.pcs.forEach((o, oi) => { if (oi !== 2 && !o.items.some((x) => x.variety === ItemType.BOW)) for (let i = 23; i >= 0; i--) if (o.items[i]!.variety === ItemType.ARROW && !o.equip[i]) this.give(oi, i, 2); });
    this.party.pcs.forEach((o, oi) => { if (oi === 2 || o.mainStatus !== MainStatus.ALIVE) return; const a = o.items.findIndex((x, i) => x.variety === ItemType.ARROW && !o.equip[i]); if (a >= 0 && !o.items.some((x, i) => o.equip[i] && x.variety === ItemType.ARROW)) this.hand.toggleEquip(oi, a); });
    if (!arch.items.some((it, i) => arch.equip[i] && it.variety === ItemType.ARROW)) { const a = arch.items.map((it, i) => ({ it, i })).filter((v) => v.it.variety === ItemType.ARROW).sort((x, y) => y.it.itemLevel + y.it.bonus * 2 - x.it.itemLevel - x.it.bonus * 2)[0]; if (a) this.hand.toggleEquip(2, a.i); }
    if (changed.length) this.say(`  outfit: ${changed.join(', ')}`);
  }
  private swapIn(me: number, from: number, i: number, cur: number, log: string[]): void {
    const pc = this.party.pcs[me]!; const it = this.party.pcs[from]!.items[i]!; const nm = it.fullName; const worn = cur >= 0 ? pc.items[cur]! : null;
    if (from !== me) { if (pc.items.every((x) => x.variety) || !this.give(from, i, me)) return; }
    // Being handed something sorts the pack, so find what was worn again.
    if (worn) cur = pc.items.findIndex((x, n) => pc.equip[n] && x.fullName === worn.fullName && x.variety === worn.variety);
    if (cur >= 0) { const w = pc.items[cur]!; if (pc.equip[cur]) this.hand.toggleEquip(me, cur); if (pc.equip[cur]) return; void w; }
    const j = pc.items.findIndex((x, n) => !pc.equip[n] && x.fullName === nm && x.variety === it.variety); if (j < 0) return;
    this.hand.toggleEquip(me, j); if (pc.equip[j]) log.push(`${pc.name}:${nm}`);
    else if (cur >= 0 && !pc.equip[cur]) { const back = pc.items.findIndex((x, n) => !pc.equip[n] && n === cur); if (back >= 0) this.hand.toggleEquip(me, back); }
  }
  equip(pc: number, re: RegExp): boolean {
    const p = this.party.pcs[pc]!; const i = p.items.findIndex((it, n) => it.variety && !p.equip[n] && re.test(it.fullName)); if (i < 0) return false;
    this.hand.toggleEquip(pc, i); return !!p.equip[i];
  }
  hasItem(re: RegExp): [number, number] | null {
    for (let p = 0; p < 6; p++) { const i = this.party.pcs[p]!.items.findIndex((it) => it.variety && re.test(it.fullName)); if (i >= 0) return [p, i]; } return null;
  }
  async useItem(pc: number, slot: number): Promise<void> {
    const mark = this.full.length; await this.hand.useItem(pc, slot); await this.settle(); this.say(`  used: ${this.newsFrom(mark).slice(0, 4).join(' / ').trim()}`);
  }

  // ------------------------------------------------------- casting and care
  /** Cast out of combat; `on` is a square to aim at, `pc` a party member to cast on. */
  async cast(caster: number, spell: Spell, on?: Location, pc?: number): Promise<boolean> {
    const p = this.party.pcs[caster]!; if (!pcCanCastSpell(this.session, p, spell)) return false;
    this.stats.spells++;
    await this.hand.castTownSpell(caster, spell, pc ?? null); await this.settle();
    if (this.session.mode === GameMode.TOWN_TARGET) {
      if (!on) throw new Stuck(`${Spell[spell]} wants a target`); await this.hand.aimTown(on); await this.settle();
      if ((this.session.mode as GameMode) === GameMode.TOWN) { await this.hand.afterPartyTurn(); await this.settle(); }
    }
    return true;
  }
  /** Spend spell points on wounds, poison and disease. */
  async heal(frac = 0.75, reserve = 0): Promise<void> {
    for (let n = 0; n < 60; n++) {
      // Nobody casts from inside an antimagic field.
      if (this.session.inTown && this.town.hasField(this.at.x, this.at.y, FieldType.FIELD_ANTIMAGIC)) return;
      const pcs = this.party.pcs; const live = pcs.map((p, i) => ({ p, i })).filter((v) => v.p.mainStatus === MainStatus.ALIVE);
      const c = (s: Spell) => live.filter((v) => pcCanCastSpell(this.session, v.p, s) && v.p.curSp - (SPELLS[s]!.cost ?? 0) >= reserve).sort((a, b) => b.p.curSp - a.p.curSp)[0]?.i ?? -1;
      const sick = live.find((v) => (v.p.status[Status.POISON] ?? 0) > 0);
      if (sick) { const s = [Spell.POISON_CURE, Spell.POISON_WEAKEN].find((x) => c(x) >= 0); if (s !== undefined) { await this.cast(c(s), s, undefined, sick.i); continue; } }
      const dis = live.find((v) => (v.p.status[Status.DISEASE] ?? 0) > 0);
      if (dis && c(Spell.DISEASE_CURE) >= 0) { await this.cast(c(Spell.DISEASE_CURE), Spell.DISEASE_CURE, undefined, dis.i); continue; }
      const hurt = live.filter((v) => v.p.curHealth < v.p.maxHealth * frac).sort((a, b) => a.p.curHealth / a.p.maxHealth - b.p.curHealth / b.p.maxHealth);
      if (!hurt.length) return;
      if (hurt.length >= 3) { const s = [Spell.HEAL_ALL, Spell.HEAL_ALL_LIGHT].find((x) => c(x) >= 0); if (s !== undefined) { await this.cast(c(s), s); continue; } }
      const gap = hurt[0]!.p.maxHealth - hurt[0]!.p.curHealth;
      const s = (gap > 40 ? [Spell.HEAL_MAJOR, Spell.HEAL, Spell.HEAL_MINOR] : gap > 10 ? [Spell.HEAL, Spell.HEAL_MINOR] : [Spell.HEAL_MINOR, Spell.HEAL]).find((x) => c(x) >= 0);
      if (s === undefined) return; await this.cast(c(s), s, undefined, hurt[0]!.i);
    }
  }
  /** How rested the party is, 0..1, by its worst health and its casters' points. */
  /** Drink one of `pc`'s own (or hand over somebody else's) potions or items matching `re`; false when there are none. */
  async drink(pc: number, re: RegExp): Promise<boolean> {
    let at = this.party.pcs[pc]!.items.findIndex((i) => i.variety && re.test(i.fullName));
    if (at < 0) { const h = this.hasItem(re); if (!h || !this.give(h[0], h[1], pc)) return false; at = this.party.pcs[pc]!.items.findIndex((i) => i.variety && re.test(i.fullName)); }
    if (at < 0) return false; await this.useItem(pc, at); return true;
  }
  /** Fill the casters up from the Ring of Endless Magery (45 points a charge), down to `least` charges. */
  async brim(upTo = 0.7, least = 5, pcs = [3, 4, 5]): Promise<void> {
    const keeper = this.hasItem(/Ring of Magery/)?.[0]; if (keeper === undefined) return;
    for (const pc of pcs) { const p = this.party.pcs[pc]!; for (let n = 0; n < 4 && p.mainStatus === MainStatus.ALIVE && p.curSp < p.maxSp * upTo; n++) { const h = this.hasItem(/Ring of Magery/); if (!h || this.party.pcs[h[0]]!.items[h[1]]!.charges <= least) break; if (!await this.drink(pc, /Ring of Magery/)) break; } }
    const h = this.hasItem(/Ring of Magery/); if (h && h[0] !== keeper) this.give(h[0], h[1], keeper);
  }
  /** Have whoever can cure the poisoned and the diseased do so, out of combat. */
  async cure(): Promise<void> {
    for (const [st, sp] of [[Status.DISEASE, Spell.DISEASE_CURE], [Status.POISON, Spell.POISON_CURE]] as const) for (let pc = 0; pc < 6; pc++) for (let k = 0; k < 6; k++) {
      const p = this.party.pcs[pc]!; if (p.mainStatus !== MainStatus.ALIVE || (p.status[st] ?? 0) <= 0) break;
      const by = this.party.pcs.findIndex((q) => pcCanCastSpell(this.session, q, sp)); if (by < 0 || !(await this.cast(by, sp, undefined, pc))) break;
    }
  }
  fitness(): number {
    const l = this.party.pcs.filter((p) => p.mainStatus === MainStatus.ALIVE); const hp = Math.min(...l.map((p) => p.curHealth / p.maxHealth));
    const sp = l.filter((p) => p.maxSp > 5); return Math.min(hp, sp.length ? sp.reduce((a, p) => a + p.curSp, 0) / sp.reduce((a, p) => a + p.maxSp, 0) : 1);
  }
  private async careOutdoors(): Promise<void> { await this.heal(0.6, 4); if (this.fitness() < 0.5 && this.party.food > 20) await this.camp(); }
  /** Camp outdoors until rested. */
  async camp(tries = 12): Promise<void> {
    if (!this.outdoors) await this.leave(); const rode = this.party.inHorse >= 0; if (rode) await this.dismount();
    for (let i = 0; i < tries && this.fitness() < 0.95; i++) {
      await this.heal(0.9); const mark = this.full.length; const ok = await this.hand.rest(); await this.settle();
      if ((this.session.mode as GameMode) === GameMode.COMBAT) { await this.fight(); continue; }
      if (!ok) {
        const why = this.full.slice(mark).join(' ');
        if (/Not enough food/.test(why)) { this.say('  camp: NOT ENOUGH FOOD'); return; }
        for (let j = 0; j < 12; j++) { const open = DIRS.filter(([dx, dy]) => { const t = this.ter(this.at.x + dx, this.at.y + dy); return t >= 0 && this.univ.terrainType(t).blockage < 3 && this.univ.terrainType(t).special === TerSpec.NONE && !this.outSpots?.has(k(this.at.x + dx, this.at.y + dy)); }); if (!open.length) break; await this.hand.move(open[this.roll(0, open.length - 1)]![2]); await this.settle(); if (this.session.mode === GameMode.COMBAT) { await this.fight(); break; } }
      }
    }
    if (rode) await this.mount();
    this.say(`  camped: fitness ${this.fitness().toFixed(2)}, food ${this.party.food}, day ${this.day}`);
  }
  /** Long waits in a safe town spot until casters are back (slow, but free). */
  async waitUntil(f: () => boolean, max = 200): Promise<void> {
    for (let i = 0; i < max && !f(); i++) { await this.hand.wait(); await this.settle(); await this.alert(); }
  }

  /** Go back out, camp, and come back to where the party was. */
  async retreat(): Promise<void> {
    const t = this.townNum; const es = this.entrances(t);
    // A level with no door of its own: sit tight where it's quiet instead.
    if (!es.length || this.noExit.has(t)) { await this.sit(); return; }
    try { await this.leave(); } catch (e) { if (!(e instanceof Stuck)) throw e; this.noExit.add(t); await this.sit(); return; }
    await this.camp(); await this.toTown(t);
  }
  private restedTo: number | null = null;
  noExit = new Set<number>();
  /** Stand still a turn. */
  /** Cast Dispel Barrier at (x, y) until it gives. */
  async dispel(x: number, y: number, tries = 40): Promise<void> {
    const up = () => [FieldType.BARRIER_FORCE, FieldType.BARRIER_FIRE, FieldType.BARRIER_CAGE].some((f) => this.town.hasField(x, y, f));
    for (let n = 0; n < tries && up(); n++) { const by = [3, 4].find((c) => this.party.pcs[c]!.mainStatus === MainStatus.ALIVE && this.party.pcs[c]!.curSp >= 6); if (by === undefined) { await this.hand.wait(); await this.settle(); await this.alert(); } else await this.cast(by, Spell.DISPEL_BARRIER, { x, y }); }
    if (up()) this.fail(`the barrier at (${x},${y}) holds`);
  }
  seesThrough(x: number, y: number): boolean { return this.univ.terrainType(this.ter(x, y)).blockage === 0; }
  /** Whether the ground itself lets the party stand at (x, y), whatever lies on it. */
  terrainFree(x: number, y: number): boolean { return this.univ.terrainType(this.ter(x, y)).blockage < 2; }
  /** One move, without stopping to fight whatever is about. */
  async step(d: string): Promise<void> { const q = DIRS.find((v) => Direction[v[2]] === d); if (!q) this.fail(`no direction ${d}`); await this.hand.move(q[2]); await this.settle(); }
  /** One long wait in town (the W key), standing up to whatever comes. */
  async wait(): Promise<void> { await this.hand.wait(); await this.settle(); await this.alert(); }
  /** Let one turn go by, whatever is about. */
  async turn(): Promise<void> { await this.hand.pause(); await this.settle(); }
  async pauseOnce(): Promise<void> { await this.hand.pause(); await this.settle(); await this.alert(); }
  // For the few fights that want a plan of their own: open combat, act by hand, then hand over to `fight`.
  get inFight(): boolean { return this.session.mode === GameMode.COMBAT; }
  ap(): number { return this.univ.currentPc?.ap ?? 0; }
  async begin(d: Direction = Direction.N): Promise<void> { if (!this.inFight) { this.hand.startCombat(d); await this.hand.afterPartyTurn(); await this.settle(); } }
  async stand(): Promise<void> { await this.hand.parry(); await this.settle(); }
  async combatStep(x: number, y: number): Promise<void> { await this.hand.combatMove({ x, y }); await this.settle(); }
  /** Wait in a good spot for trouble to come, and fight it there. */
  async holdHere(turns: number): Promise<void> { for (let i = 0; i < turns; i++) { if (this.hostiles(8).length) { await this.fight(); i = 0; if (++this.stood > 20) break; } else { await this.hand.pause(); await this.settle(); } } this.stood = 0; }
  private stood = 0;
  /** A dangerous walk, taken in short legs with a rest whenever the party is worn. */
  async trek(x: number, y: number, rest = 0.6, o: WalkOpts = {}): Promise<void> {
    const t = this.townNum;
    for (let i = 0; i < 80 && this.townNum === t; i++) {
      if (this.fitness() < rest) await this.sit(0.9, 30);
      try { await this.go(x, y, { ...o, max: 12 }); return; } catch (e) { if (!(e instanceof Stuck) || !/gave up/.test(e.message)) throw e; }
    }
  }
  /** Long waits where the party stands, until it's rested or the wait stops helping. */
  async sit(to = 0.85, max = 60): Promise<void> {
    const d = this.day; for (let i = 0; i < max && this.fitness() < to; i++) { await this.heal(0.9, 6); await this.hand.wait(); await this.settle(); await this.alert(); }
    this.say(`  waited: fitness ${this.fitness().toFixed(2)}, day ${d}->${this.day}`);
  }
  /** Wait in place until one caster has this many spell points; gives up (and says so) if the waiting does not help. */
  async mana(pc: number, points: number, max = 60): Promise<void> {
    const p = this.party.pcs[pc]!;
    for (let i = 0; i < max && p.curSp < points; i++) { if (p.mainStatus !== MainStatus.ALIVE) this.fail(`${p.name} is down and cannot rest`); await this.hand.wait(); await this.settle(); await this.alert(); }
    if (p.curSp < points) this.fail(`${p.name} still has only ${p.curSp} spell points`);
  }
  /** What lies about here, and how far a walk it is. */
  treasure(min = 5): string {
    return this.town.items.filter((i) => i.variety && i.value >= min && !i.property).map((i) => `${i.fullName}${i.charges > 1 ? `x${i.charges}` : ''}@${i.itemLoc.x},${i.itemLoc.y}${i.contained ? 'c' : ''}:${this.townPath(i.itemLoc, { near: 1 })?.length ?? '-'}`).join('; ');
  }
  /** Search a list of containers, or everything that holds something worth it and can be reached without a locked door. */
  async search(min = 20, o: WalkOpts = {}): Promise<void> {
    const done = new Set<string>(); const t = this.townNum;
    for (let n = 0; n < 60 && this.townNum === t; n++) {
      if (this.fitness() < 0.5) await this.retreat();
      const c = this.town.items.filter((i) => i.variety && !i.property && (i.value * Math.max(1, i.charges) >= min || i.variety === ItemType.GOLD) && !done.has(`${i.itemLoc.x},${i.itemLoc.y}`))
        .map((i) => ({ i, p: this.townPath(i.itemLoc, { near: 1, ...o }) })).filter((v) => v.p).sort((a, b) => a.p!.length - b.p!.length)[0];
      if (!c) break; const { x, y } = c.i.itemLoc; done.add(`${x},${y}`);
      try { if (c.i.contained) { await this.go(x, y, { near: 1, ...o }); await this.look(x, y); } else { await this.go(x, y, { near: 1, ...o }); await this.loot(4); } } catch (e) { if (!(e instanceof Stuck)) throw e; this.say(`  (${e.message})`); }
    }
    await this.outfit();
  }
  xp(): string { return this.party.pcs.map((p) => `${p.experience}/${p.level * p.getTnl()}`).join(' '); }
  /** Roam the country round here looking for trouble, camping when worn, until `until` says enough. */
  async hunt(until: () => boolean, o: { radius?: number; legs?: number; food?: number } = {}): Promise<void> {
    const c = { ...this.at }; const r = o.radius ?? 25; const f0 = this.stats.fights; const x0 = this.party.totalXpGained;
    for (let i = 0; i < (o.legs ?? 60) && !until() && this.party.food > (o.food ?? 25); i++) {
      if (this.fitness() < 0.55) await this.camp();
      const q = { x: c.x + this.roll(0, 2 * r) - r, y: c.y + this.roll(0, 2 * r) - r };
      const qt = this.ter(q.x, q.y); if (qt < 0 || this.univ.terrainType(qt).blockage >= 3 || this.univ.terrainType(qt).special !== TerSpec.NONE) continue;
      const p = this.outPath(q, { spots: false }); if (!p || p.length > r * 3) continue;
      await this.maybe(() => this.go(q.x, q.y, { spots: false }));
      if (!this.outdoors) await this.leave();
    }
    this.say(`> hunted: ${this.stats.fights - f0} fights, ${this.party.totalXpGained - x0} xp, day ${this.day}; ${this.xp()}`);
  }
  /** Hunt down every hostile creature that can be walked to. */
  async sweep(o: { skip?: RegExp; rest?: number; only?: (m: Creature) => boolean; spots?: boolean; locked?: boolean; max?: number; until?: () => boolean; recover?: () => Promise<void> } = {}): Promise<number> {
    /** `recover`: how to get somewhere safe, rest and come back; without it, the way in. */
    const w = { spots: o.spots, locked: o.locked ?? false }; const t = this.townNum; const no = new Set<Creature>(); let n = 0; const k0 = this.stats.kills;
    for (let i = 0; i < (o.max ?? 400); i++) {
      if (this.townNum !== t || o.until?.()) break;
      if (this.fitness() < (o.rest ?? 0.6)) { await this.heal(0.8); if (this.fitness() < (o.rest ?? 0.6)) { await (o.recover ? o.recover() : this.retreat()); no.clear(); } }
      const c = this.town.monsters.filter((m) => m.isAlive && !m.isFriendly && !no.has(m) && !(o.skip?.test(m.getName())) && !this.shunned(m) && (!o.only || o.only(m)))
        .map((m) => ({ m, d: dist(m.curLoc, this.at) })).sort((a, b) => a.d - b.d).slice(0, 12)
        .map((v) => ({ ...v, p: this.townPath(v.m.curLoc, w) })).filter((v) => { if (!v.p) no.add(v.m); return v.p; }).sort((a, b) => a.p!.length - b.p!.length)[0];
      if (!c) { if (this.town.monsters.some((m) => m.isAlive && !m.isFriendly && !no.has(m) && !(o.skip?.test(m.getName())) && !this.shunned(m) && (!o.only || o.only(m)))) continue; break; }
      if (this.tough(c.m) && this.fitness() < 0.85 && this.fitness() < (this.restedTo ?? 1) && c.p!.length < 40) { await (o.recover ? o.recover() : this.retreat()); this.restedTo = Math.min(0.85, this.fitness()); continue; }
      const h = c.m.health; const at = this.at; n++;
      const p = c.p!; const stop = p[Math.max(0, p.length - 3)]!;
      try { await this.go(stop.x, stop.y, { ...w, max: 12 }); } catch (e) { if (!(e instanceof Stuck)) throw e; if (!/gave up/.test(e.message)) no.add(c.m); }
      if (this.townNum === t && c.m.isAlive && c.m.health === h && this.at.x === at.x && this.at.y === at.y) { if (!(await this.alert())) no.add(c.m); else if (c.m.isAlive && c.m.health === h) no.add(c.m); }
    }
    this.say(`> swept ${this.scen.towns[t]?.name ?? t}: ${this.stats.kills - k0} met, ${this.townNum === t ? this.town.monsters.filter((m) => m.isAlive && !m.isFriendly).map((m) => `${m.getName()}(${m.curLoc.x},${m.curLoc.y})`).join(' ').slice(0, 300) || 'none left' : '-'}`);
    return n;
  }

  // ---------------------------------------------------------------- fighting
  /** Spend freely on this party's spell points when the other side is worth this much of a fight. */
  async fight(): Promise<void> {
    const s = this.session; const mark = this.full.length; const hp0 = this.party.pcs.map((p) => p.curHealth);
    const alive0 = this.party.pcs.map((p) => p.mainStatus);
    if (s.mode === GameMode.TOWN) {
      const near = this.hostiles(12).sort((a, b) => dist(a.curLoc, this.at) - dist(b.curLoc, this.at))[0]; if (!near) return;
      const dx = Math.sign(near.curLoc.x - this.at.x); const dy = Math.sign(near.curLoc.y - this.at.y);
      const d = DIRS.find(([a, b]) => a === dx && b === dy)?.[2] ?? Direction.N;
      if (!this.hand.startCombat(d)) { if (this.party.inBoat >= 0 || this.party.inHorse >= 0) { await this.hand.pause(); await this.settle(); } return; }
      await this.hand.afterPartyTurn(); await this.settle();
    }
    this.stats.fights++; this.holdTurns = 0; this.hpAtStart = hp0.reduce((a, h) => a + h, 0);
    const foes = new Map<string, number>(); const seen = new Set<Creature>();
    const still = { score: -1, acts: 0 }; let idle = 0; let acts = 0; const arena = s.whichCombatType === 0;
    while (s.mode === GameMode.COMBAT) {
      if (++acts > 3000) throw new Stuck(`endless fight with ${[...foes.keys()].join(', ')}`);
      const all = this.town.monsters.filter((m) => m.isAlive && !m.isFriendly);
      const vis = arena ? all : all.filter((m) => this.party.pcs.some((p) => p.mainStatus === MainStatus.ALIVE && dist(p.combatPos, m.curLoc) <= 12 && s.canSeeLight(p.combatPos, m.curLoc) < 5 && s.partyCanSeeMonst(m))).filter((m) => !this.fragile(m) && !(this.leaveFrozen && this.frozen(m)));
      for (const m of vis) if (!seen.has(m)) { seen.add(m); foes.set(m.getName(), (foes.get(m.getName()) ?? 0) + 1); }
      if (!vis.length) {
        idle++;
        if (arena) { if (await this.arenaLoot()) continue; }
        if (arena || idle > (this.leaveFrozen ? 1 : 6)) { if (this.hand.endCombat()) { await this.settle(); if (!arena) await this.hand.afterPartyTurn(); await this.settle(); break; } if (idle > 150) throw new Stuck(`combat won't end: ${this.full.slice(-2).join(' / ')}`); await this.regroup(); continue; }
        await this.hand.parry(); await this.settle(); continue;
      }
      idle = 0;
      // Breaking off: a fight that's going badly two steps from the way out.
      if (!arena && this.bail?.() && this.hand.endCombat()) { await this.settle(); break; }
      // Nobody can hurt anybody (a foe in sight behind a wall, say): leave off, and leave it be.
      const score = all.reduce((a, m) => a + m.health, 0) * 10000 + this.party.pcs.reduce((a, p) => a + p.curHealth, 0);
      if (score !== still.score) { still.score = score; still.acts = acts; }
      else if (acts - still.acts > 120 && !arena) { for (const m of vis) this.outOfReach.add(m); if (this.hand.endCombat()) { await this.settle(); await this.hand.afterPartyTurn(); await this.settle(); break; } }
      const cur = this.univ.curPc; const ap = this.univ.currentPc?.ap ?? 0; const rnd = this.full.length;
      await this.act(vis); await this.settle();
      if (s.mode !== GameMode.COMBAT) break;
      if (this.univ.curPc === cur && (this.univ.currentPc?.ap ?? 0) === ap && this.full.length - rnd >= 0) { await this.hand.parry(); await this.settle(); }
    }
    const dead = this.party.pcs.filter((p, i) => alive0[i] === MainStatus.ALIVE && p.mainStatus !== MainStatus.ALIVE).map((p) => `${p.name} ${MainStatus[p.mainStatus]}`);
    if (dead.length) { this.deaths.push(...dead); this.say(`  !! DIED: ${dead.join(', ')}`); if (this.strict) throw new Stuck(`lost ${dead.join(', ')} to ${[...foes.keys()].join(', ')} at ${JSON.stringify(this.at)}`); }
    const lost = this.party.pcs.reduce((a, p, i) => a + Math.max(0, hp0[i]! - p.curHealth), 0);
    this.stats.kills += seen.size; void mark;
    this.say(`  fight @${this.outdoors ? `out(${this.at.x},${this.at.y})` : `${this.townNum}(${this.at.x},${this.at.y})`}: ${[...foes].map(([n, c]) => c > 1 ? `${c} ${n}` : n).join(', ')} | -${lost}hp, hp ${this.party.pcs.map((p) => p.curHealth).join('/')} sp ${this.party.pcs.map((p) => p.curSp).join('/')}`);
    if (!this.outdoors && s.mode === GameMode.TOWN) { await this.loot(); if (this.rich) await this.brim(0.4); await this.heal(this.rich ? 0.75 : 0.5, 6); await this.outfit(); }
  }
  private async arenaLoot(): Promise<boolean> {
    const pc = this.univ.currentPc; const { items } = this.hand.reach(pc.combatPos) as { items: Item[] };
    const want = items.filter((i) => this.worth(i) && !this.skipItem.has(i)); if (!want.length) return false;
    const room = maxWeight(pc) - curWeight(pc); const names: string[] = [];
    for (const it of want) { const n = it.fullName; if (it.variety === ItemType.GOLD || it.variety === ItemType.FOOD || (pc.items.some((x) => !x.variety) && it.weight < room)) { this.grab(it, this.univ.curPc); names.push(n); } else { const c = (this.tries.get(it) ?? 0) + 1; this.tries.set(it, c); if (c >= 6) this.skipItem.add(it); } }
    if (names.length) this.say(`  loot: ${names.join(', ').slice(0, 200)}`);
    this.hand.takeAp(4); this.hand.monsterActionsCombat(); await this.settle(); return true;
  }
  private async regroup(): Promise<void> {
    const pc = this.univ.currentPc; const lead = this.party.pcs.find((p) => p.mainStatus === MainStatus.ALIVE && p !== pc);
    if (lead && dist(lead.combatPos, pc.combatPos) > 2 && await this.stepToward(lead.combatPos, 2)) { await this.settle(); return; }
    await this.hand.parry(); await this.settle();
  }
  combatPath(from: Location, goal: (x: number, y: number) => boolean): Location[] | null {
    const t = this.town; const s = this.session;
    return this.dijkstra(from, goal, (x, y) => {
      if (!t.isOnMap(x, y)) return Infinity; if (goal(x, y) && t.monsterAt({ x, y })) return 2;
      const pcHere = this.party.pcs.find((p) => p.mainStatus === MainStatus.ALIVE && p.combatPos.x === x && p.combatPos.y === y);
      const ter = this.univ.terrainType(t.record.terrain[x]![y]!);
      if (pcHere) return pcHere.ap > 0 ? 7 : 14;
      if (s.isBlocked({ x, y })) return ter.special === TerSpec.CHANGE_WHEN_STEP_ON && !t.monsterAt({ x, y }) ? 4 : Infinity;
      if (s.whichCombatType === 0 && t.record.terrain[x]![y] === s.arenaBorder()) return Infinity;
      let w = 2; if (ter.special === TerSpec.DAMAGING || ter.special === TerSpec.DANGEROUS) w += 60;
      for (const f of [FieldType.BARRIER_FIRE, FieldType.WALL_FIRE, FieldType.WALL_FORCE, FieldType.WALL_ICE, FieldType.WALL_BLADES, FieldType.FIELD_QUICKFIRE, FieldType.CLOUD_SLEEP, FieldType.CLOUD_STINK, FieldType.FIELD_WEB]) if (t.hasField(x, y, f)) w += 30;
      return w;
    });
  }
  private async stepToward(to: Location, near: number): Promise<boolean> {
    const pc = this.univ.currentPc; const p = this.combatPath(pc.combatPos, (x, y) => Math.max(Math.abs(x - to.x), Math.abs(y - to.y)) <= near);
    if (!p?.length) return false; return this.hand.combatMove(p[0]!);
  }

  /** From a safe distance, drop a blast spell on a square (fire can only be cast in combat mode). */
  async blast(x: number, y: number, sp = Spell.FIREBALL, minD = 4): Promise<boolean> {
    const s = this.session; const rng = SPELLS[sp]!.range ?? 8;
    for (let n = 0; n < 12; n++) {
      if (!this.party.pcs.some((p) => p.mageSpells[sp] && p.curSp >= (SPELLS[sp]!.cost ?? 0) * 2 + 4)) await this.sit(0.85);
      for (let i = 0; i < 4; i++) await this.keepLight(160);
      const spots: Location[] = [];
      for (let a = -rng + 2; a < rng - 1; a++) for (let b = -rng + 2; b < rng - 1; b++) { const q = { x: x + a, y: y + b }; const d = dist(q, { x, y }); if (d < minD + (n % 3 === 2 ? 1 : 0) || d > rng - 2 || !this.town.isOnMap(q.x, q.y) || this.session.townIsBlocked(q) || s.canSeeLight(q, { x, y }) >= 5) continue; spots.push(q); }
      const best = spots.map((q) => ({ q, p: this.townPath(q, {}) })).filter((v) => v.p).sort((u, v) => u.p!.length - v.p!.length)[n % 4]; if (!best) throw new Stuck(`nowhere to cast at (${x},${y}) from`);
      await this.go(best.q.x, best.q.y); const t0 = this.ter(x, y); if (!this.hand.startCombat(Direction.N)) continue; await this.hand.afterPartyTurn(); await this.settle();
      const sees = (q: Location) => dist(q, { x, y }) >= 3 && dist(q, { x, y }) <= rng && s.canSeeLight(q, { x, y }) < 5;
      for (let i = 0; i < 60 && s.mode === GameMode.COMBAT && this.ter(x, y) === t0; i++) {
        const p = this.univ.currentPc;
        if (!pcCanCastSpell(s, p, sp)) { await this.hand.parry(); await this.settle(); continue; }
        if (sees(p.combatPos)) { await this.combatCast(sp, [{ x, y }]); continue; }
        const w = this.combatPath(p.combatPos, (a, b) => sees({ x: a, y: b }) && !s.isBlocked({ x: a, y: b }) && !this.forbid?.(a, b));
        if (!w?.length || w.length > 15 || !(await this.hand.combatMove(w[0]!))) await this.hand.parry(); await this.settle();
      }
      if (s.mode === GameMode.COMBAT) await this.fight(); await this.settle();
      if (this.ter(x, y) !== t0) { this.say(`  blasted (${x},${y})`); return true; }
    }
    throw new Stuck(`(${x},${y}) still stands`);
  }

  /** How much of the party's strength this fight deserves, 0..1. */
  danger(vis: Creature[]): number {
    const them = vis.filter((m) => !this.frozen(m)).reduce((a, m) => a + Math.max(1, m.mon.level, (this.magic(m) ? 5 + Math.max(m.mon.cl, m.mon.mu) * 2 : 0) + (this.breathes(m) ? 8 : 0)) * (0.5 + m.health / 30), 0);
    const us = this.party.pcs.reduce((a, p) => a + (p.mainStatus === MainStatus.ALIVE ? (p.level + 2) * (0.5 + p.curHealth / 30) : 0), 0);
    // What the fight has already cost says more than anyone's level does.
    const lost = 1 - this.party.pcs.reduce((a, p) => a + Math.max(0, p.curHealth), 0) / Math.max(1, this.hpAtStart);
    return Math.min(1, Math.max(this.wary, them / Math.max(1, us) / 1.2, lost * 3));
  }

  /** The least danger (0..1) to take any fight for. */
  wary = 0;
  /** Paralysed is as good as dead: don't waste strength on what can't move, just walk on. */
  leaveFrozen = false;
  /** How dangerous (0..1) a fight must be for a dry caster to drink an energy potion; 0 never. */
  quaff = 0;
  /** With the Ring of Endless Magery in hand: cast freely, and fill up from it after a fight. */
  rich = false;
  /** Strike at once: no blessing first. */
  noBless = false;
  /** What must not be wounded (it splits): freeze it, or leave it be. */
  splits: RegExp | null = null;
  private fragile(m: Creature): boolean { return !!this.splits?.test(m.getName()); }
  /** Against casters: fight from inside an antimagic field, where no spell can be aimed at us. */
  shield = false;
  /**
   * A spellcaster to cage: no monster with magic may step into an antimagic field
   * (`monst_check_one_special_terrain`), so a cloud on top of one leaves it unable to cast or to
   * move, and shuts its friends out. The casters stay outside to keep the cloud up.
   */
  cage: Creature | null = null;
  /** Save the casters' strength until at least this many foes are close (or somebody is badly hurt). */
  thrift = 0;
  /** Give the stretch up as soon as anybody dies, rather than find out at its end. */
  strict = false;
  /** In a town: leave off the fight as soon as this says so (and then get out). */
  bail: (() => boolean) | null = null;
  /** Kill these before anything else in sight: what summons, say. */
  first: RegExp | null = null;
  private prior(a: Creature, b: Creature): number { return this.first ? Number(this.first.test(b.getName())) - Number(this.first.test(a.getName())) : 0; }
  private outOfReach = new Set<Creature>();
  private hpAtStart = 1;
  private breathes(m: Creature): boolean { return [MonstAbil.DAMAGE, MonstAbil.DAMAGE2, MonstAbil.STATUS, MonstAbil.STATUS2].some((k) => { const a = m.mon.abil[k]; return !!a?.active && a.gen?.type !== MonstGen.TOUCH; }); }
  private holdTurns = 0;
  private async act(vis: Creature[]): Promise<void> {
    const s = this.session; const pc = this.univ.currentPc; const me = pc.combatPos; const dng = this.danger(vis);
    if (pc.mainStatus !== MainStatus.ALIVE) { await this.hand.parry(); return; }
    const can = (sp: Spell) => pcCanCastSpell(s, pc, sp) && pc.ap >= 1;
    const sees = (m: Creature) => s.canSeeLight(me, m.curLoc) < 5;
    const adj = vis.filter((m) => this.adjacent(me, m) && !this.fragile(m));
    if (this.cage?.isAlive) {
      const t = this.cage; const inField = (l: Location) => this.town.hasField(l.x, l.y, FieldType.FIELD_ANTIMAGIC); const d = dist(me, t.curLoc);
      if (this.casts(pc)) {
        const front = this.party.pcs.filter((p) => p !== pc && !this.casts(p) && p.mainStatus === MainStatus.ALIVE && dist(p.combatPos, t.curLoc) <= 2);
        const thin = [-1, 0, 1].some((a) => [-1, 0, 1].some((e) => { const q = { x: t.curLoc.x + a, y: t.curLoc.y + e }; return this.town.isOnMap(q.x, q.y) && !s.isBlocked(q) && !inField(q); }));
        if (!inField(me) && (!inField(t.curLoc) || thin || front.some((p) => !inField(p.combatPos))) && d <= 8 && sees(t) && can(Spell.ANTIMAGIC)) return this.combatCast(Spell.ANTIMAGIC, [{ ...t.curLoc }]);
        if (inField(me) || d < 3) {
          const back = this.combatPath(me, (x, y) => !inField({ x, y }) && dist({ x, y }, t.curLoc) >= 3 && dist({ x, y }, t.curLoc) <= 6 && !s.isBlocked({ x, y }) && !this.party.pcs.some((p) => p !== pc && p.mainStatus === MainStatus.ALIVE && p.combatPos.x === x && p.combatPos.y === y));
          if (back?.length && back.length < 8 && await this.hand.combatMove(back[0]!)) return;
        }
        const hurt = this.party.pcs.map((p, i) => ({ p, i })).filter((v) => v.p.mainStatus === MainStatus.ALIVE && v.p.curHealth < v.p.maxHealth * 0.6 && !inField(v.p.combatPos)).sort((x, y) => x.p.curHealth - y.p.curHealth)[0];
        if (hurt) for (const sp of [Spell.HEAL_MAJOR, Spell.HEAL]) if (can(sp)) return this.combatCast(sp, undefined, hurt.i);
        if (this.party.pcs.filter((p) => !this.casts(p)).some((p) => (p.status[Status.BLESS_CURSE] ?? 0) < 3) && pc.curSp > 30 && can(Spell.BLESS_MAJOR)) return this.combatCast(Spell.BLESS_MAJOR);
        await this.hand.parry(); return;
      }
      if (this.adjacent(me, t)) { await this.hand.combatMove(this.nearPart(me, t)); return; }
      if (adj.length) { await this.hand.combatMove(this.nearPart(me, adj[0]!)); return; }
      const p = this.combatPath(me, (x, y) => x === t.curLoc.x && y === t.curLoc.y); if (p?.length && p.length < 12 && await this.hand.combatMove(p[0]!)) return;
      if (pc.ap >= 3 && sees(t) && pc.items.some((it, i) => pc.equip[i] && it.variety === ItemType.CROSSBOW) && pc.items.some((it, i) => pc.equip[i] && it.variety === ItemType.BOLTS) && this.hand.handleMissile()) { await this.hand.fireMissileAt(t.curLoc); return; }
      await this.hand.parry(); return;
    }
    if (this.shield && vis.some((m) => m.mon.mu > 0 || m.mon.cl > 0)) {
      const inField = (l: Location) => this.town.hasField(l.x, l.y, FieldType.FIELD_ANTIMAGIC); const us = this.party.pcs.filter((p) => p.mainStatus === MainStatus.ALIVE); const covered = us.filter((p) => inField(p.combatPos)).length;
      if (!inField(me) && covered < Math.ceil(us.length * 0.67) && can(Spell.ANTIMAGIC)) {
        let best = { v: 0, at: me }; for (let x = me.x - 4; x <= me.x + 4; x++) for (let y = me.y - 4; y <= me.y + 4; y++) { const c = { x, y }; if (!this.town.isOnMap(x, y) || inField(c) || s.canSeeLight(me, c) >= 5 || s.sightObscurity(x, y) >= 5) continue; const v = us.filter((p) => dist(p.combatPos, c) <= 2).length - 0.01 * dist(c, me); if (v > best.v) best = { v, at: c }; }
        if (best.v >= 2) return this.combatCast(Spell.ANTIMAGIC, [best.at]);
      }
      // Inside it, let them come: shoot, strike what is next to us, and otherwise stand.
      if (covered >= 2 && !adj.length) {
        const bow = pc.items.some((it, i) => pc.equip[i] && (it.variety === ItemType.BOW || it.variety === ItemType.CROSSBOW)) && pc.items.some((it, i) => pc.equip[i] && (it.variety === ItemType.ARROW || it.variety === ItemType.BOLTS));
        if (bow && pc.ap >= 3) { const t = vis.filter((m) => sees(m) && dist(me, m.curLoc) <= 11).sort((a, b) => this.prior(a, b) || a.health - b.health)[0]; if (t && this.hand.handleMissile()) { await this.hand.fireMissileAt(t.curLoc); return; } }
        if (!inField(me)) { const spot = us.find((p) => p !== pc && inField(p.combatPos)); if (spot && dist(me, spot.combatPos) > 1 && await this.stepToward(spot.combatPos, 1)) return; }
        if (!this.casts(pc) || inField(me)) { await this.hand.parry(); return; }
      }
    }
    // Healing comes first.
    const low = this.party.pcs.map((p, i) => ({ p, i })).filter((v) => v.p.mainStatus === MainStatus.ALIVE && v.p.curHealth < v.p.maxHealth * 0.45).sort((a, b) => a.p.curHealth / a.p.maxHealth - b.p.curHealth / b.p.maxHealth);
    if (pc.skill(Skill.PRIEST_SPELLS) >= 3 && low.length) {
      if (low.length >= 3) for (const sp of [Spell.HEAL_ALL, Spell.HEAL_ALL_LIGHT]) if (can(sp)) return this.combatCast(sp);
      for (const sp of low[0]!.p.maxHealth > 50 ? [Spell.HEAL_MAJOR, Spell.HEAL, Spell.HEAL_MINOR] : [Spell.HEAL, Spell.HEAL_MINOR]) if (can(sp)) return this.combatCast(sp, undefined, low[0]!.i);
    }
    if (pc.curHealth < pc.maxHealth * 0.35 && pc.ap >= 3) { const i = pc.items.findIndex((it) => it.variety === ItemType.POTION && it.ident && /heal|curing/i.test(it.fullName)); if (i >= 0 && /heal/i.test(pc.items[i]!.fullName)) { await this.hand.useItem(this.univ.curPc, i); await this.hand.afterPartyTurn(); return; } }
    if (this.quaff && this.casts(pc) && pc.skill(Skill.MAGE_SPELLS) + pc.skill(Skill.PRIEST_SPELLS) >= 6 && pc.curSp < (this.rich ? 25 : 10) && dng > this.quaff && pc.ap >= 1) {
      let i = pc.items.findIndex((it) => it.variety && /Ring of Magery/.test(it.fullName) && it.charges > 0); if (i < 0) i = pc.items.findIndex((it) => it.variety === ItemType.POTION && /energy/i.test(it.fullName)); if (i >= 0) { const what = pc.items[i]!.fullName; await this.hand.useItem(this.univ.curPc, i); await this.hand.afterPartyTurn(); this.say(`  ${pc.name} uses ${what}`); return; }
    }
    // Haste and blessings in a real fight.
    if (!this.noBless && dng > 0.22 && can(Spell.BLESS_MAJOR) && !(this.thrift > 0 && vis.filter((m) => !this.frozen(m)).length < this.thrift)) {
      // It stacks: 5% to hit and a point of damage a level, up to eight; twice is worth it in a hard fight.
      const enough = dng > 0.35 ? 4 : 1;
      const plain = this.party.pcs.filter((p) => p.mainStatus === MainStatus.ALIVE && ((p.status[Status.BLESS_CURSE] ?? 0) <= enough || (p.status[Status.HASTE_SLOW] ?? 0) <= 0)).length;
      if (plain >= 3) return this.combatCast(Spell.BLESS_MAJOR);
    }
    if (!this.noBless && dng > 0.4) {
      const hasted = this.party.pcs.filter((p) => p.mainStatus === MainStatus.ALIVE && (p.status[Status.HASTE_SLOW] ?? 0) <= 0).length;
      const unblessed = this.party.pcs.filter((p) => p.mainStatus === MainStatus.ALIVE && (p.status[Status.BLESS_CURSE] ?? 0) <= 0).length;
      const most = Math.max(1, Math.ceil(this.party.pcs.filter((p) => p.mainStatus === MainStatus.ALIVE).length * 0.6));
      if (hasted >= most && can(Spell.HASTE_MAJOR)) return this.combatCast(Spell.HASTE_MAJOR);
      if (unblessed >= most && can(Spell.BLESS_PARTY)) return this.combatCast(Spell.BLESS_PARTY);
    }
    // A caster with room to spare backs off from what's coming, and casts with the last action point (any will do).
    if (this.casts(pc) && pc.curSp >= 2 && !adj.length && pc.ap >= 2 && pc.ap <= 5 && await this.backOff(pc, vis)) return;
    const ahead = pc.level > this.party.pcs.reduce((a, p) => a + p.level, 0) / 6; const few = this.thrift > 0 && vis.filter((m) => !this.frozen(m) && dist(me, m.curLoc) <= 7).length < this.thrift && Math.min(...this.party.pcs.filter((p) => p.mainStatus === MainStatus.ALIVE).map((p) => p.curHealth / p.maxHealth)) > 0.4;
    const shot = few || dng < 0.25 && ahead && !this.rich ? null : this.bestSpell(pc, vis, this.rich ? Math.max(dng, 0.8) : dng, sees); if (shot) return this.combatCast(shot.sp, shot.at);
    const bow = pc.items.some((it, i) => pc.equip[i] && (it.variety === ItemType.BOW || it.variety === ItemType.CROSSBOW)) && pc.items.some((it, i) => pc.equip[i] && (it.variety === ItemType.ARROW || it.variety === ItemType.BOLTS));
    const thrown = pc.items.some((it, i) => pc.equip[i] && (it.variety === ItemType.THROWN_MISSILE || it.variety === ItemType.MISSILE_NO_AMMO));
    if ((bow || thrown) && !adj.length && pc.ap >= (bow ? 3 : 2)) {
      const t = vis.filter((m) => sees(m) && !this.fragile(m) && dist(me, m.curLoc) <= (bow ? 11 : 7)).sort((a, b) => this.prior(a, b) || Number(this.magic(b)) - Number(this.magic(a)) || a.health - b.health || dist(me, a.curLoc) - dist(me, b.curLoc))[0];
      if (t && this.hand.handleMissile()) { await this.hand.fireMissileAt(t.curLoc); return; }
    }
    if (adj.length) { const t = adj.sort((a, b) => this.prior(a, b) || Number(this.magic(b)) - Number(this.magic(a)) || a.health - b.health)[0]!; if (pc.ap >= 1) { await this.hand.combatMove(this.nearPart(me, t)); return; } }
    // Many or strong: let them come onto our fire rather than run into it.
    const guns = this.party.pcs.some((p) => p.mainStatus === MainStatus.ALIVE && p.curSp >= 5 && this.casts(p)) || bow;
    const nearest = Math.min(...vis.map((m) => Math.min(...this.party.pcs.filter((p) => p.mainStatus === MainStatus.ALIVE).map((p) => dist(p.combatPos, m.curLoc)))));
    if (this.holdTurns < 24 && nearest > 3 && dng > 0.45 && guns && !this.casts(pc)) { this.holdTurns += nearest <= 2 ? 0.3 : 1; await this.hand.parry(); return; }
    const soft = this.casts(pc) || (bow && !thrown);
    if (!soft || (dng < 0.35 && !low.some((l) => l.p === pc)) || vis.length === 0) {
      const goal = (x: number, y: number) => { const m = this.town.monsterAt({ x, y }); return !!m && m.isAlive && !m.isFriendly && vis.includes(m) && !this.fragile(m); };
      const want = this.first && vis.some((m) => this.first!.test(m.getName())) ? (x: number, y: number) => goal(x, y) && this.first!.test(this.town.monsterAt({ x, y })!.getName()) : null;
      const p = (want && this.combatPath(me, want)) || this.combatPath(me, goal); if (p?.length && p.length < 30) { await this.hand.combatMove(p[0]!); return; }
    }
    // No line, nothing to reach: a caster without a view moves up, or everyone digs in.
    if (soft && !vis.some(sees)) { const t = vis.sort((a, b) => dist(me, a.curLoc) - dist(me, b.curLoc))[0]!; if (dist(me, t.curLoc) > 3 && await this.stepToward(t.curLoc, 3)) return; }
    await this.hand.parry();
  }
  /** One step away from the nearest foes, if that is any better than here. */
  private async backOff(pc: Player, vis: Creature[]): Promise<boolean> {
    const me = pc.combatPos; const s = this.session; const awake = vis.filter((m) => !this.frozen(m)); if (!awake.length) return false; const near = (a: Location) => Math.min(...awake.map((m) => Math.max(Math.abs(m.curLoc.x - a.x), Math.abs(m.curLoc.y - a.y))));
    const d0 = near(me); if (d0 > 5) return false;
    const mates = this.party.pcs.filter((p) => p !== pc && p.mainStatus === MainStatus.ALIVE);
    const value = (a: Location) => near(a) * 2 - Math.max(0, Math.min(...mates.map((p) => dist(p.combatPos, a)), 99) - 3);
    let best: Location | null = null; let bv = value(me) + 0.5;
    for (const [dx, dy] of DIRS) {
      const c = { x: me.x + dx, y: me.y + dy }; if (!this.town.isOnMap(c.x, c.y) || s.sightObscurity(c.x, c.y) >= 5) continue;
      if (mates.some((p) => p.combatPos.x === c.x && p.combatPos.y === c.y) || this.town.monsterAt(c)) continue;
      const p = this.combatPath(me, (x, y) => x === c.x && y === c.y); if (!p || p.length !== 1) continue;
      if (!vis.some((m) => s.canSeeLight(c, m.curLoc) < 5 && dist(c, m.curLoc) <= 8)) continue;
      const v = value(c); if (v > bv) { bv = v; best = c; }
    }
    if (!best) return false; const ap = pc.ap; await this.hand.combatMove(best); return pc.ap < ap;
  }
  /** Spell casters, who summon and curse for as long as they stand. */
  isFrozen(m: Creature): boolean { return this.frozen(m); }
  private frozen(m: Creature): boolean { return (m.status[Status.PARALYZED] ?? 0) > 2 || (m.status[Status.ASLEEP] ?? 0) > 2; }
  /** The chance a paralysis takes (`Creature.sleep`'s own sum). */
  private freezeOdds(m: Creature): number {
    const res = (m.mon.resist as unknown as Record<number, number>)[DamageType.MAGIC] ?? 100; if (res <= 0) return 0;
    return Math.max(0, Math.min(1, ((CHARM_ODDS[Math.trunc(m.mon.level / 2)] ?? 0) + 25) * res / 10000));
  }
  private magic(m: Creature): boolean { return (m.mon.mu > 0 || m.mon.cl > 0) && m.summonTime === 0; }
  private adjacent(a: Location, m: Creature): boolean {
    for (let x = 0; x < m.xWidth; x++) for (let y = 0; y < m.yWidth; y++) if (Math.max(Math.abs(m.curLoc.x + x - a.x), Math.abs(m.curLoc.y + y - a.y)) <= 1) return true; return false;
  }
  private nearPart(a: Location, m: Creature): Location {
    for (let x = 0; x < m.xWidth; x++) for (let y = 0; y < m.yWidth; y++) if (Math.max(Math.abs(m.curLoc.x + x - a.x), Math.abs(m.curLoc.y + y - a.y)) <= 1) return { x: m.curLoc.x + x, y: m.curLoc.y + y }; return m.curLoc;
  }

  private bestSpell(pc: Player, vis: Creature[], dng: number, sees: (m: Creature) => boolean): { sp: Spell; at?: Location[] } | null {
    const s = this.session; const lvl = pc.level; const b = pc.statAdj(Skill.INTELLIGENCE); const me = pc.combatPos;
    const res = (m: Creature, type: 'fire' | 'cold' | 'magic' | 'none') => { const r = m.mon.resist as unknown as Map<number, number> | Record<number, number>; const g = (n: number) => (r instanceof Map ? r.get(n) : r?.[n]) ?? 100; const ty = type === 'fire' ? 1 : type === 'cold' ? 5 : type === 'magic' ? 3 : -1; return ty < 0 ? 1 : g(ty) / 100; };
    const cand: { sp: Spell; at?: Location[]; v: number }[] = [];
    const can = (sp: Spell) => pcCanCastSpell(s, pc, sp); const L = this.avg();
    // Casters and the strong are worth killing first.
    const eff = (d: number, m: Creature) => this.fragile(m) ? -40 : Math.min(d, m.health + 4) * (this.frozen(m) ? 0.3 : 1) * (this.magic(m) ? 4 : 1) * (m.mon.level > L * 1.5 + 2 ? 1.4 : 1);
    const area = (sp: Spell, r: number, dmg: number, type: 'fire' | 'cold' | 'magic') => {
      if (!can(sp)) return; const rng = SPELLS[sp]!.range ?? 8; let best = { v: 0, at: me };
      for (const m of vis) for (const [dx, dy] of [[0, 0], ...DIRS.map((d) => [d[0], d[1]])] as [number, number][]) {
        const c = { x: m.curLoc.x + dx, y: m.curLoc.y + dy }; if (dist(me, c) > rng || s.canSeeLight(me, c) >= 5 || s.sightObscurity(c.x, c.y) >= 5) continue;
        const inA = (p: Location) => r === 1 ? Math.max(Math.abs(p.x - c.x), Math.abs(p.y - c.y)) <= 1 : dist(p, c) <= 2;
        if (this.town.monsters.some((f) => f.isAlive && f.isFriendly && inA(f.curLoc))) continue;
        // A healthy fighter can stand in the edge of a blast that's worth it; nobody else.
        const hit = this.party.pcs.filter((p) => p.mainStatus === MainStatus.ALIVE && inA(p.combatPos)); if (hit.some((p) => p === pc || p.curHealth - dmg < p.maxHealth * 0.5)) continue;
        const v = vis.filter((q) => inA(q.curLoc)).reduce((a, q) => a + eff(dmg * res(q, type), q), 0) - hit.length * dmg * 1.6; if (v > best.v) best = { v, at: c };
      }
      if (best.v > 0) cand.push({ sp, at: [best.at], v: best.v / (1 + (1 - dng) * (SPELLS[sp]!.cost ?? 0) * 0.35) });
    };
    const fb = Math.min(9, 1 + Math.trunc(lvl * 2 / 3) + b) + 1;
    area(Spell.FIREBALL, 1, fb * 3.5, 'fire'); area(Spell.FLAMESTRIKE, 1, fb * 1.4 * 3.5, 'fire');
    area(Spell.FIRESTORM, 2, (Math.min(12, 1 + Math.trunc(lvl * 2 / 3) + b) + 2) * 3.5, 'fire'); area(Spell.DIVINE_THUD, 2, Math.min(18, Math.trunc(lvl * 7 / 10) + 2 * b) * 3.5, 'magic');
    const one = (sp: Spell, dmg: number, type: 'fire' | 'cold' | 'magic' | 'none', ok: (m: Creature) => boolean = () => true) => {
      if (!can(sp)) return; const rng = SPELLS[sp]!.range ?? 8;
      for (const m of vis) if (ok(m) && dist(me, m.curLoc) <= rng && sees(m)) { const d = dmg * res(m, type); cand.push({ sp, at: [m.curLoc], v: (eff(d, m) * (d >= m.health ? 1.3 : 1)) / (1 + (1 - dng) * (SPELLS[sp]!.cost ?? 0) * 0.35) }); }
    };
    one(Spell.SPARK, 5, 'magic'); one(Spell.FLAME, Math.min(10, 1 + Math.trunc(lvl / 3) + b) * 3.5, 'fire'); one(Spell.ICE_BOLT, Math.min(20, lvl + b) * 2.5, 'cold');
    one(Spell.WOUND, Math.min(7, 2 + b + Math.trunc(lvl / 2)) * 2.5, 'none'); one(Spell.KILL, 55 + lvl * 2, 'magic', (m) => m.health > 25);
    const multi = (sp: Spell, n: number, dmg: number, type: 'fire' | 'cold' | 'magic') => {
      if (!can(sp) || n < 1) return; const ts = vis.filter((m) => sees(m) && !this.fragile(m) && dist(me, m.curLoc) <= (SPELLS[sp]!.range ?? 8)).sort((a, c) => a.health - c.health).slice(0, n); if (!ts.length) return;
      cand.push({ sp, at: ts.map((m) => m.curLoc), v: ts.reduce((a, m) => a + eff(dmg * res(m, type), m), 0) / (1 + (1 - dng) * (SPELLS[sp]!.cost ?? 0) * 0.35) });
    };
    const t = Math.trunc; multi(Spell.ARROWS_DEATH, Math.max(1, t(lvl / 8) + t(b / 3)), 15 + lvl + 3 * b, 'magic'); multi(Spell.SMITE, Math.max(1, Math.min(8, t(lvl / 4) + t(b / 2))), 6, 'cold');
    if (can(Spell.PARALYZE)) {
      const ts = vis.filter((m) => sees(m) && !this.frozen(m) && m.summonTime === 0 && dist(me, m.curLoc) <= 8 && m.health > 25).map((m) => ({ m, v: this.freezeOdds(m) * Math.min(160, m.health + 20) * (this.magic(m) ? 2.5 : 1) * (this.breathes(m) ? 1.5 : 1) }))
        .filter((t) => t.v > 12).sort((a, c) => c.v - a.v).slice(0, Math.max(1, t(lvl / 8) + t(b / 3)));
      if (ts.length) cand.push({ sp: Spell.PARALYZE, at: ts.map((t) => t.m.curLoc), v: (this.leaveFrozen ? 3 : 1) * ts.reduce((a, t) => a + t.v, 0) / (1 + (1 - dng) * 7 * 0.15) });
    }
    if (can(Spell.CURSE) && dng > 0.3) {
      const ts = vis.filter((m) => sees(m) && m.summonTime === 0 && m.health > 150 && (m.status[Status.BLESS_CURSE] ?? 0) > -4 && ((m.mon.resist as unknown as Record<number, number>)[DamageType.MAGIC] ?? 100) > 0 && dist(me, m.curLoc) <= (SPELLS[Spell.CURSE]!.range ?? 8)).slice(0, 1);
      if (ts.length) cand.push({ sp: Spell.CURSE, at: ts.map((m) => m.curLoc), v: 22 });
    }
    if (can(Spell.PARALYSIS_MASS)) {
      const ts = vis.filter((m) => sees(m) && !this.frozen(m) && m.summonTime === 0 && dist(me, m.curLoc) <= 8 && m.health > 25);
      if (ts.length >= 4) cand.push({ sp: Spell.PARALYSIS_MASS, v: (this.leaveFrozen ? 3 : 1) * ts.reduce((a, m) => a + Math.max(0, this.freezeOdds(m) - 0.25) * Math.min(160, m.health + 20) * (this.magic(m) ? 2.5 : 1), 0) / (1 + (1 - dng) * 20 * 0.1) });
    }
    if (!cand.length) return null; cand.sort((a, c) => c.v - a.v); const c0 = cand[0]!; return c0.v >= 1.2 ? c0 : null;
  }

  async combatCast(sp: Spell, at?: Location[], pcTarget?: number): Promise<void> {
    const s = this.session; this.stats.spells++;
    if (!this.hand.castCheck(SPELLS[sp]!.type!)) { await this.settle(); if (s.mode === GameMode.COMBAT) await this.hand.parry(); return; }
    await this.hand.combatCast(sp, pcTarget ?? null);
    if (s.mode === GameMode.SPELL_TARGET || s.mode === GameMode.FANCY_TARGET) {
      if (!at?.length) throw new Stuck(`${Spell[sp]} wants a target`);
      if (SPELLS[sp]!.refer === SpellRefer.FANCY) { for (const a of at) if (s.spellTargeting) await this.hand.addTarget(a); if (s.spellTargeting) await this.hand.castTargets(); }
      else await this.hand.aimCombat(at[0]!);
    }
    await this.settle();
  }
}
import { skillNames } from '../src/data/enumTags';
const SKILL_IDS = skillNames as readonly string[];
export { Spell, Skill, Status, equipItem, ShopItemType };
