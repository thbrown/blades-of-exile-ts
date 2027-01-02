/**
 * Game data Exile 3 keeps in EXILE3.EXE rather than in a data file: the
 * terrain types and where a new game starts. Each value is read from the
 * table the game itself consults, found by following the code (FORMATS.md,
 * "Tables in the EXE").
 */

import { FieldType } from '../../src/data/fields';
import { SpellPat } from '../../src/data/pattern';
import type { LegacyItem, LegacyMonster } from '../../src/fileio/legacy/structs';
import { BLADBASE_ITEMS } from './bladbaseExtras';
import { neAutoDataSegment, readNeSegment } from './ne';

export const E3_TERRAIN_COUNT = 256;

/**
 * The pictures of terrain 255's stand-ins (`withTer255` in emit.ts), which
 * are terrains `E3_TERRAIN_COUNT` on in this order: 255 is a different
 * terrain in each town that has it.
 */
export const E3_TER_255_STANDINS = [228, 231, 229, 217];
/** Every terrain that is E3's 255 in some town: 255 itself and its stand-ins. */
export const E3_TER_255_ALL = [255, ...E3_TER_255_STANDINS.map((_, i) => E3_TERRAIN_COUNT + i)];

export interface E3TerrainType {
  /** String `301 + id`. */
  name: string;
  /**
   * 0–239: TER1–TER5, 50 to a sheet. 300–314: an animation in TERANIM, four
   * frames side by side, three animations to a row.
   */
  pic: number;
  /** 0–5, BoE's `eTerObstruct` scale; outdoors, 3 and up stops the party. */
  blockage: number;
  /**
   * Passable in a boat. The outdoor move code (`FUN_1010_7169`) lets a party
   * in a boat onto these despite their blockage; it is a list of ids in the
   * code, not a table.
   */
  boat: boolean;
  /** What happens when the party moves into it; null for nothing. */
  special: E3TerrainSpecial | null;
  /** A town creature won't step onto it (`readE3MonsterRefusals`). */
  monstRefuses: boolean;
  /**
   * The kind of outdoor combat arena fought on it (`DS:3850`, int16s, read by
   * `FUN_10d8_342b`): 0–13, an index into `src/game/e3Arena.ts`'s tables.
   */
  arena: number;
}

/**
 * E3's doors, as BoE terrain specials. E3 has no special field: the move code
 * switches on the terrain id (`FUN_10c0_0c97`, a jump table at `10c0:186a`)
 * and the lock-pick code on another (`FUN_10d8_3f67`, `10d8:4182`).
 */
export type E3TerrainSpecial =
  /**
   * A conveyor belt carrying the party toward `dir` (eDirection: 0 N, 2 E,
   * 4 S, 6 W). E3's move code (near `exile3.c:59327`) refuses a step against
   * 247–250, and its per-turn code carries the party along them, as BoE
   * 1997's legacy terrain specials 16–19 do.
   */
  | { kind: 'belt'; dir: number }
  /** Bumping it turns it into `to` and plays sound `sound`. */
  | { kind: 'step-change'; to: number; sound: number }
  /** Using it turns it into `to` and plays sound `sound`. */
  | { kind: 'use-change'; to: number; sound: number }
  /**
   * Locked: picking (or bashing) it turns it into `to`. `pickable` false is a
   * door E3's lock-pick code refuses outright.
   */
  | { kind: 'unlock'; to: number; pickable: boolean }
  /** Readable: a sign location on it has text (`sign_locs`). */
  | { kind: 'sign' };

/**
 * The terrains a sign can stand on: the three "w. Sign" walls, the two free
 * signs, the obelisk and the basalt runes. These are exactly the terrains
 * under E3's 630 sign locations, towns and zones together. The code that
 * reads them has not been found, so this list comes from the data.
 */
const SIGN_TERRAINS = new Set([110, 127, 142, 213, 214, 252]);

/** Door sound: `play_sound(-58)` in both door arms. */
const DOOR_SOUND = 58;
/**
 * Closing sound: E3's code never closes a door (see `base + 6` below), but it
 * ships a sound 59 byte-for-byte BoE's door closing, which is what BoE's own
 * open doors play on Use.
 */
const DOOR_CLOSE_SOUND = 59;

function doorSpecial(t: number): E3TerrainSpecial | null {
  // Three styles of wall (stone, basalt, adobe), each with the same run of
  // doors: 101–107, 118–124, 133–139.
  for (const base of [101, 118, 133]) {
    // `base`: a secret door drawn as plain wall; bumping it finds the door
    // (`base + 1`, "Wall (w. Secret Door)", which lets the party through).
    if (t === base) return { kind: 'step-change', to: base + 1, sound: DOOR_SOUND };
    // `base + 2`: a closed door; it opens into `base + 6`, "Open Door".
    if (t === base + 2) return { kind: 'step-change', to: base + 6, sound: DOOR_SOUND };
    // `base + 3`: locked, and a successful pick adds 3 (`base + 6`, open).
    if (t === base + 3) return { kind: 'unlock', to: base + 6, pickable: true };
    // `base + 4`, `base + 5`: locked past picking. Unlock still opens
    // `base + 4` (`readE3Unlocks`); `base + 5` is past magic too.
    if (t === base + 4 || t === base + 5) return { kind: 'unlock', to: base + 6, pickable: false };
    // `base + 6`, open: Use closes it again (`base + 2`), as BoE's open door
    // does. **Not found in E3's code**: its Use (`FUN_10c0_425c`) has no door
    // arm, but the user remembers closing doors in Exile III, so it is here
    // on their word (2026-09-28), with BoE's closing sound, which E3 ships.
    if (t === base + 6) return { kind: 'use-change', to: base + 2, sound: DOOR_CLOSE_SOUND };
  }
  return null;
}

/**
 * E3's two bridges. A boat that reaches one is asked whether to go under or
 * land (dialog 1086), outdoors (`1010:7597`) and in town (`1010:815e`).
 */
export const E3_BRIDGES: ReadonlySet<number> = new Set([0x48, 0x49]);

/** `FUN_1010_7169`'s boat test: 22, 24–35, 50–64, 71, 74, 75, 86, and the bridges. */
function boatPassable(t: number): boolean {
  return E3_BRIDGES.has(t) || t === 0x16 || (t >= 0x18 && t <= 0x23) || (t >= 0x32 && t <= 0x40)
    || t === 0x47 || t === 0x4a || t === 0x4b || t === 0x56;
}

/**
 * What a road reaches into: E3's `place_road` (`1050:5460`, BoE 1997's with
 * the same rectangles) draws an arm toward a neighbour whose terrain is on
 * this list, the 44 bytes at `DS:1608` that `1050:5417` searches. Bridges,
 * doors, portcullises, towns, roads, walkways and special encounters. BoE
 * tests pictures instead (`extend_road_terrain`), OBoE trims.
 */
export function readE3RoadJoins(exe: Uint8Array): number[] {
  const ds = readNeSegment(exe, neAutoDataSegment(exe));
  return [...new Set(ds.subarray(0x1608, 0x1608 + 0x2c))];
}

/**
 * `DS:30b0`: the nine terrains Move Mountains crumbles (`FUN_10b0_6d91`, E3's
 * `crumble_wall`, from the spell's arm at `10b0:61ed`): the plain, cracked
 * and moldy walls of stone, basalt and adobe (111–113, 128–130, 143–145).
 * BoE marks such terrain CRUMBLING; E3 keeps a list.
 */
export function readE3Crumbles(exe: Uint8Array): number[] {
  const ds = readNeSegment(exe, neAutoDataSegment(exe));
  return Array.from(ds.subarray(0x30b0, 0x30b0 + 9));
}

/**
 * Exile III's Unlock spell, as the `unlock` = `exile3:…` flag (`doors.ts`).
 * Its arm in `cast_town_spell` (`10b0:6402`) jumps on `terrain − 103`
 * through a table of 38 words at `10b0:679c`; this reads the table and names
 * each handler. `641a` rolls, and on success makes the door `t − 1` for 104,
 * 121 and 136 and `t − 2` otherwise (`10b0:6494`–`64f2`): both the closed
 * door of the run, `base + 2`, not the open one a pick gives. `651b` is the
 * door past magic ("Didn't work.", sound 41); `650f` "Door already
 * unlocked.", `6515` "It's open, silly!", `6531` "Doesn't work on
 * portculli.", `6537` "Wrong terrain type.". The rolled doors are each
 * run's `base + 3` *and* `base + 4`, though both of `base + 4` and `base + 5`
 * are past picking: the Pit of the Wyrm's two locked doors (137) are spell
 * only.
 */
export function readE3Unlocks(exe: Uint8Array): string {
  const code = readNeSegment(exe, (0x10b0 - 0x1000) / 8 + 1);
  const v = new DataView(code.buffer, code.byteOffset, code.byteLength);
  const kinds = new Map([[0x641a, 'roll'], [0x651b, 'proof'], [0x650f, 'already'], [0x6515, 'open'], [0x6531, 'portcullis']]);
  const by = new Map<string, string[]>();
  for (let i = 0; i < 38; i++) {
    const t = 103 + i;
    const kind = kinds.get(v.getUint16(0x679c + 2 * i, true));
    if (!kind) continue;
    const entry = kind === 'roll' ? `${t}>${[0x68, 0x79, 0x88].includes(t) ? t - 1 : t - 2}` : String(t);
    by.set(kind, [...(by.get(kind) ?? []), entry]);
  }
  return [...by].map(([k, ts]) => `${k}=${ts.join(',')}`).join(';');
}

/**
 * `DS:29b2`: `can_find_town` for a new party, which `FUN_10b0_053c` copies
 * to party+0x8485. The towns whose byte is 0 start off the map: E3 hides 15
 * (22, 26, 32, 54, 70, 71, 74–79, 86, 87, 92) until a script, a map or a
 * paid answer shows them. Only towns below 120 have a byte.
 */
export function readE3HiddenTowns(exe: Uint8Array): number[] {
  const ds = readNeSegment(exe, neAutoDataSegment(exe));
  const t = ds.subarray(0x29b2, 0x29b2 + 120);
  return [...t.keys()].filter((i) => t[i] === 0);
}

/**
 * What a hidden town's entrance shows as. The outdoor loader (`10d8:4532`)
 * swaps each entrance whose town isn't found for this 12-byte table
 * (`DS:3c0a`, copied to the stack), indexed by terrain − 217, and back once it
 * is. BoE keeps the same thing in a town terrain's `flag1`.
 */
export function readE3HiddenEntrances(exe: Uint8Array): Map<number, number> {
  const ds = readNeSegment(exe, neAutoDataSegment(exe));
  return new Map([...ds.subarray(0x3c0a, 0x3c0a + 12)].map((t, i) => [217 + i, t]));
}

/**
 * The terrains a town creature won't step onto: the jump table at the end of
 * E3's `monst_check_special_terrain` (`FUN_1090_2e2b`, 26 ids at `1090:3595`
 * and their handlers 52 bytes on), keeping those whose handler refuses the
 * step (`jmp 0x3525`, `mov al, 0`): the walk-through cave walls 7/10/13/16,
 * the lava (75, 76; a creature with bit 8 of its flags at +0x146f may
 * cross it — 75 converts as damaging ground instead), the portal, the floors 151/153/187/200, the pit border and
 * the special-encounter squares. The secret walls refuse too, but they have
 * a special of their own (`secret-doors`). The closed doors open, and the bed
 * refuses only some creatures (`FUN_1090_2960`); neither is kept.
 *
 * Lava 76 refuses only a creature without the fire-immunity bit (8, set
 * when the fire array at segment 39 + 5000 is 2, `1090:0285`), which is the
 * converter's fire immunity (`readE3Monsters`, resist 0): 20 squares in
 * towns 31, 52, 57, 73, 98 and 104, and the 26 monsters whose byte is 2.
 * The emitter says so in the terrain's flag1. Lava 75 converts as damaging
 * ground, which BoE's step check already lets a fire-immune creature cross.
 *
 * E3's blockage 2 is a different list (lava, portals, town and cave entrances,
 * levers, floor 152): the party's placement, its horses and boats, and the
 * outdoor groups (`1080:1440`, `1080:14a4`) read it; a town creature's step
 * never does (`FUN_1080_0fee` asks only blockage 3 and up).
 */
export function readE3MonsterRefusals(exe: Uint8Array): Set<number> {
  const code = readNeSegment(exe, (0x1090 - 0x1000) / 8 + 1);
  const v = new DataView(code.buffer, code.byteOffset, code.byteLength);
  // The handlers that are a bare `jmp 0x3525`, and lava's, which refuses
  // unless the creature's fire bit is set.
  const refusing = new Set([0x3439, 0x34c9, 0x34cd, 0x34d1, 0x34f1]);
  const out = new Set<number>();
  for (let i = 0; i < 26; i++) {
    const t = v.getUint16(0x3595 + 2 * i, true);
    if (refusing.has(v.getUint16(0x3595 + 52 + 2 * i, true))) out.add(t);
  }
  return out;
}

/**
 * E3's three stashes: the towns whose dropped items are kept, and where.
 * Leaving the town (`10d8:272e`) copies each of `t_i`'s 115 items that isn't
 * a preset's (`+12` clear) into the stash for that town (party block
 * `1168:84de`, `:a12b`, `:bd78`, in this order), and clears the rest;
 * entering it (`10d8:1484`) copies the stash back before the presets go
 * down. Fort Emergence (21) keeps only two corners, x 22–28 by y 30–35 and
 * x 57 on by y 0–8; towns 102 and 111 keep everything. They are BoE's
 * storage rects, a town with two among them (`Scenario.storeItemRects`).
 */
export const E3_STASHES: { town: number; rects: { left: number; top: number; right: number; bottom: number }[] }[] = [
  { town: 21, rects: [{ left: 22, top: 30, right: 28, bottom: 35 }, { left: 57, top: 0, right: 63, bottom: 8 }] },
  { town: 102, rects: [{ left: 0, top: 0, right: 63, bottom: 63 }] },
  { town: 111, rects: [{ left: 0, top: 0, right: 63, bottom: 63 }] },
];

/** `DS:3850`: each terrain's arena kind, the first of `FUN_10d8_342b`'s tables. */
export const E3_ARENA_KINDS = 0x3850;

export function readE3Terrain(exe: Uint8Array, strings: Map<number, string>): E3TerrainType[] {
  // `terrain_pic[256]`: segment 33 (`1100:00a0`), little-endian int16s.
  const seg33 = readNeSegment(exe, 33);
  const pics = new DataView(seg33.buffer, seg33.byteOffset + 0xa0, E3_TERRAIN_COUNT * 2);
  // `terrain_blocked[256]` at `DS:1c7e`, read by `FUN_1080_14f9` (blocked if >= 3).
  const ds = readNeSegment(exe, neAutoDataSegment(exe));
  const blocked = ds.subarray(0x1c7e, 0x1c7e + E3_TERRAIN_COUNT);
  const arenas = new DataView(ds.buffer, ds.byteOffset + E3_ARENA_KINDS, E3_TERRAIN_COUNT * 2);
  const refusals = readE3MonsterRefusals(exe);
  return Array.from({ length: E3_TERRAIN_COUNT }, (_, t) => ({
    name: strings.get(301 + t) ?? `Terrain ${t}`,
    pic: pics.getInt16(t * 2, true),
    blockage: blocked[t] ?? 0,
    boat: boatPassable(t),
    arena: arenas.getInt16(t * 2, true),
    monstRefuses: refusals.has(t),
    special: SIGN_TERRAINS.has(t) ? { kind: 'sign' }
      : t >= 247 && t <= 250 ? { kind: 'belt', dir: (t - 247) * 2 } : doorSpecial(t),
  }));
}

export interface E3Start {
  town: number;
  loc: { x: number; y: number };
}

/**
 * A new game (`FUN_1010_6b20`) calls `start_town_mode(21, 9)`, and entry
 * direction 9 puts the party at the location held in `DS:05f0`.
 */
export function readE3Start(exe: Uint8Array): E3Start {
  const ds = readNeSegment(exe, neAutoDataSegment(exe));
  return { town: 21, loc: { x: ds[0x5f0] ?? 0, y: ds[0x5f1] ?? 0 } };
}

/** A new PC's gear in E3: two items by species, and a new game's bonus pool. */
export interface E3StartItems {
  /** Human, Nephil, Slith: the items for slots 0 and 1, both worn. */
  bySpecies: [number, number][];
  /** A new game's third item, one of these, half the time. */
  bonus: number[];
}

/**
 * E3's starting gear (`FUN_1010_6b20` at `1010:6bbe`): word pairs at DGROUP
 * 0x5f2, indexed `race * 4` bytes, and twelve words at 0x5fe for the third
 * item, `get_ran(1,0,11)`. A PC made mid-game (`10b0:12bf`) copies its pairs
 * from DGROUP 0x3000, which holds the same six words.
 */
export function readE3StartItems(exe: Uint8Array): E3StartItems {
  const ds = readNeSegment(exe, neAutoDataSegment(exe));
  const word = (off: number) => (ds[off] ?? 0) | ((ds[off + 1] ?? 0) << 8);
  const words = (off: number, n: number) => Array.from({ length: n }, (_, i) => word(off + 2 * i));
  const pairs = words(0x5f2, 6);
  const midGame = words(0x3000, 6);
  if (pairs.some((w, i) => w !== midGame[i])) throw new Error('E3 start items: DGROUP 0x5f2 and 0x3000 disagree');
  return {
    bySpecies: [0, 1, 2].map((r) => [pairs[2 * r]!, pairs[2 * r + 1]!]),
    bonus: words(0x5fe, 12),
  };
}

/**
 * A boat or horse in E3's starting tables: BoE 1997's `boat_record_type`,
 * 10 bytes, little-endian in memory. Record `k` is E3's vehicle `k`; record 0
 * is never used, since `in_boat`/`in_horse` 0 means "none".
 */
export interface E3Vehicle {
  loc: { x: number; y: number };
  town: number;
  exists: boolean;
  /** Someone else's (for sale); false once it is the party's. */
  property: boolean;
}

/**
 * E3's boats and horses as a new game has them: 30 of each, in DGROUP at
 * 0x2be0 and 0x2d0c, which `FUN_10b0_0b7c` copies into the party record
 * (party+0x12ea and +0x6a68; `in_boat` is at +0x6a66 and `in_horse` at +0x6b94).
 * Outdoor ones (town 200) would need their sector, which the tables leave 0;
 * the only one is boat 0, which is never used.
 */
export function readE3Vehicles(exe: Uint8Array): { boats: E3Vehicle[]; horses: E3Vehicle[] } {
  const ds = readNeSegment(exe, neAutoDataSegment(exe));
  const read = (base: number): E3Vehicle[] => Array.from({ length: 30 }, (_, k) => {
    const r = base + 10 * k;
    return {
      loc: { x: ds[r] ?? 0, y: ds[r + 1] ?? 0 },
      town: (ds[r + 6] ?? 0) | ((ds[r + 7] ?? 0) << 8),
      exists: ds[r + 8] === 1,
      property: ds[r + 9] === 1,
    };
  });
  return { boats: read(0x2be0), horses: read(0x2d0c) };
}

/**
 * The engine's number for each of E3's vehicles, or -1 for one not placed.
 *
 * A map names a vehicle by number, and the loader (OBoE's `loadTownMapData`,
 * ported as is) resizes the list to that number: **it shrinks as well as
 * grows**, so a town that places vehicle 2 after one that placed vehicle 8
 * wipes out 3–8. The engine also copies only the vehicles that exist into
 * the party, closing any gaps. So the numbers must rise in the order the
 * loader meets them, with none missing: by town, then x, then y.
 */
export function vehicleNumbers(list: E3Vehicle[]): number[] {
  const placed = list.map((v, k) => ({ v, k })).filter(({ v, k }) => k > 0 && v.exists && v.town < 200)
    .sort((a, b) => a.v.town - b.v.town || a.v.loc.x - b.v.loc.x || a.v.loc.y - b.v.loc.y || a.k - b.k);
  const out = list.map(() => -1);
  placed.forEach(({ k }, i) => { out[k] = i; });
  return out;
}

export const E3_MONSTER_COUNT = 190;

/**
 * E3's monsters 1–190 as BoE legacy records, ready for the legacy importer's
 * `convertMonster`. Index 0 is the empty monster. The stats are E3's own:
 * segment 39's parallel arrays (`FUN_1090_0000`; FORMATS.md). `pictureNum`
 * is E3's sprite index, for `buildMonsterSheets` to replace.
 *
 * BoE's record has fields E3's lacks, and E3's code answers each:
 * - **radiation, loot**: none. E3's monster record has no such fields and no
 *   code gives a monster either (bladbase, Jeff's export of these monsters,
 *   has none for any of them too).
 * - **attitude**: E3's `place_monster` (`1090:3d56`) makes everything it
 *   places hostile A, except the troglodytes (149–154), hostile B. BoE
 *   reads the template's `default_attitude` there, so that is what it is.
 * - **summon class**: none. E3's summoning spells draw from lists of their
 *   own (`summons` = `exile3`, `src/game/e3Summons.ts`).
 * - **face**: `readE3Faces`.
 */
export function readE3Monsters(exe: Uint8Array, strings: Map<number, string>): LegacyMonster[] {
  const t = readNeSegment(exe, 39);
  const breathDice = readE3BreathDice(exe);
  const faces = readE3Faces(exe);
  const v = new DataView(t.buffer, t.byteOffset, t.byteLength);
  const u8 = (off: number, n: number) => t[off + n] ?? 0;
  const i16 = (off: number, n: number) => v.getInt16(off + 2 * n, true);
  const resist = (n: number) => [4800, 5000, 5200, 5400]
    .reduce((bits, off, k) => bits | (u8(off, n) === 1 ? 1 << (2 * k) : u8(off, n) >= 2 ? 2 << (2 * k) : 0), 0);
  const out: LegacyMonster[] = [];
  for (let n = 0; n <= E3_MONSTER_COUNT; n++) {
    out.push({
      level: u8(0, n), mName: n === 0 ? '' : strings.get(600 + n) ?? `Monster ${n}`,
      mHealth: i16(200, n), armor: u8(600, n), skill: u8(800, n),
      a: [i16(1000, n), i16(1400, n), i16(1800, n)],
      a1Type: u8(2200, n), a23Type: u8(2400, n), mType: u8(2600, n), speed: u8(2800, n),
      mu: u8(3000, n), cl: u8(3200, n),
      breath: u8(3400, n) === 0 ? 0 : (breathDice[u8(3400, n) % 10] ?? 0) + 2,
      breathType: Math.trunc(u8(3400, n) / 10),
      treasure: u8(3800, n), specSkill: u8(4000, n), poison: u8(3600, n),
      corpseItem: -1, corpseItemChance: -1, immunities: resist(n),
      xWidth: u8(4400, n) || 1, yWidth: u8(4600, n) || 1,
      radiate1: 0, radiate2: 0, defaultAttitude: n >= 149 && n <= 154 ? 3 : 1, summonType: 0,
      defaultFacialPic: faces[n] ?? 0, pictureNum: u8(4200, n),
    });
  }
  return out;
}

/**
 * E3's talking face for each monster, 1-based into TALKPORT.BMP and 0 for
 * none: the words of segment 40 (`1138:0000`), which the talk screen
 * (`1098:984e`) reads by the creature's monster number. With none it draws
 * the monster's sprite, as 1997's `place_talk_str` does. bladbase's faces
 * agree for only 122 of the 176 monsters the two share.
 */
export function readE3Faces(exe: Uint8Array): number[] {
  const t = readNeSegment(exe, 40);
  const v = new DataView(t.buffer, t.byteOffset, t.byteLength);
  return Array.from({ length: E3_MONSTER_COUNT + 1 }, (_, n) => v.getInt16(2 * n, true));
}

/**
 * The faces the talk screen gives particular people over their monster's:
 * 50 (personality, face) pairs at `DS:2364`, 28 used, that `1098:984e`
 * copies and looks the personality up in (E3's own number, 1-based).
 */
export function readE3PersonalityFaces(exe: Uint8Array): Map<number, number> {
  const ds = readNeSegment(exe, neAutoDataSegment(exe));
  const v = new DataView(ds.buffer, ds.byteOffset, ds.byteLength);
  const out = new Map<number, number>();
  for (let i = 0; i < 50; i++) {
    const p = v.getInt16(0x2364 + 4 * i, true);
    if (p > 0) out.set(p, v.getInt16(0x2366 + 4 * i, true));
  }
  return out;
}

/**
 * E3's breath byte holds two numbers (`monst_breathe`, `1018:78ca`): the tens
 * are the kind — 0 fire, 1 cold, 2 magic ("acid" in the monster dialog,
 * `1008:18e7`), the same damage types and missiles as 1997's `type[]` and
 * `missile_t[]` — and the units index this table at `DS:0878`, whose entry
 * plus 2 is the number of d8 rolled. So Exile's dragon, 14, breathes cold for
 * 6d8, not 14d8. BoE's bladbase kept the byte and moved the kind to a field
 * of its own, which is why it reads as a much stronger breath there.
 */
export function readE3BreathDice(exe: Uint8Array): number[] {
  const ds = readNeSegment(exe, neAutoDataSegment(exe));
  const v = new DataView(ds.buffer, ds.byteOffset, ds.byteLength);
  return Array.from({ length: 10 }, (_, i) => v.getInt16(0x878 + 2 * i, true));
}

/** E3 breathes at 7 squares or closer (`1018:51f0`); 1997 and OBoE at 8. */
export const E3_BREATH_RANGE = 7;

/**
 * E3's radiating special skills (`monst_radiate`, `1018:5a9c`): the field
 * each places, and where. 22 fire walls and 23 ice walls go on the ring
 * round the creature (`DS(10f8):0788`), 24 antimagic on the full 3×3
 * (`0736`) — 1997's radiate kinds 5, 8 and 6.
 */
export const E3_RADIATE: Readonly<Record<number, readonly [FieldType, SpellPat]>> = {
  22: [FieldType.WALL_FIRE, SpellPat.OPEN_SQUARE],
  23: [FieldType.WALL_ICE, SpellPat.OPEN_SQUARE],
  24: [FieldType.FIELD_ANTIMAGIC, SpellPat.SQUARE],
};

export const E3_ITEM_COUNT = 415;

/**
 * E3's item ability codes → BoE legacy ones, for items with no BoE namesake.
 * Derived by matching E3's items to bladbase's by name and taking, for each
 * E3 code, the BoE code most of its items carry (94 of 103 codes agree
 * throughout; the rest are items BoE retuned). E3 codes seen only on E3-only
 * items (60, 78, 82, 98, 102, 103, 111, 132–135, 168) are absent. 70, 97 and
 * 101 are the Accuracy Rings, Giant Gauntlets and Skill Rings, given BoE's
 * ACCURACY, GIANT_STRENGTH and SKILL for their descriptions only: the engine
 * plays them by E3's own sums (`src/game/e3Items.ts`).
 */
export const E3_ABILITY_TO_LEGACY: Readonly<Record<number, number>> = {
  0: 0, 2: 35, 3: 87, 4: 72, 5: 110, 6: 111, 8: 70, 9: 48, 10: 131, 11: 161, 12: 90, 13: 160,
  14: 0, 16: 32, 17: 158, 18: 71, 19: 124, 20: 88, 21: 91, 22: 112, 23: 113, 24: 87, 25: 49,
  26: 73, 27: 74, 28: 72, 29: 89, 30: 84, 31: 86, 32: 14, 33: 1, 34: 2, 35: 3, 36: 75, 37: 116,
  38: 114, 39: 115, 40: 85, 41: 132, 42: 55, 43: 128, 44: 118, 45: 117, 46: 50, 47: 46, 48: 57,
  49: 51, 50: 2, 51: 5, 52: 150, 53: 151, 54: 152, 55: 153, 56: 157, 57: 155, 58: 156, 59: 77,
  61: 42, 63: 85, 65: 170, 66: 33, 67: 94, 68: 159, 71: 119, 72: 119, 73: 119, 74: 55, 75: 53,
  76: 119, 77: 34, 79: 79, 80: 134, 81: 135, 83: 87, 84: 119, 85: 127, 86: 122, 87: 78, 88: 77,
  89: 120, 90: 84, 91: 119, 92: 172, 93: 11, 94: 55, 95: 56, 96: 43, 99: 40, 100: 80, 110: 52,
  115: 71, 117: 44, 118: 54, 120: 54, 121: 83, 122: 36, 123: 123, 124: 121, 125: 126, 127: 31,
  129: 45, 130: 82, 131: 4, 70: 41, 97: 43, 101: 37,
};

const WEAPON_VARIETIES = new Set([1, 2, 4, 5, 6, 23, 24, 25]);

/** E3's ability codes that curse an item (see `readE3Items`). */
const E3_CURSED = new Set([14, 95]);

/**
 * E3's items as BoE legacy records, for `convertItem`. The numbers are E3's
 * own (segment 38, 59 bytes a record; FORMATS.md). E3 has no ability strength
 * and codes abilities its own way: an item with a namesake in BoE's bladbase
 * (367 of 408) takes its ability, strength, use type, treasure class and
 * curse from there; the rest map E3's code through `E3_ABILITY_TO_LEGACY`
 * with the level as strength. Where E3's code reads the ability differently,
 * the engine asks the item's E3 code instead (`src/game/e3Items.ts`,
 * DIVERGENCES.md #23), and so is Using one (`src/game/e3ItemUse.ts`, E3's
 * `10c0:2c92`). The Lodestone and Airy Stone change as they are taken, which
 * is the engine's (`e3Taken` in `src/universe/inventory.ts`, E3's `give_to_pc`).
 * `graphicNum` is E3's picture, for `buildItemSheet` to replace.
 */
/** Each E3 item's own ability byte (+10), which `readE3Items` maps to BoE's. */
export function readE3ItemAbilities(exe: Uint8Array): number[] {
  const t = readNeSegment(exe, 38);
  return Array.from({ length: E3_ITEM_COUNT }, (_, i) => t[i * 59 + 10] ?? 0);
}

export function readE3Items(exe: Uint8Array): LegacyItem[] {
  const t = readNeSegment(exe, 38);
  const v = new DataView(t.buffer, t.byteOffset, t.byteLength);
  const text = (from: number, len: number) => {
    const b = t.subarray(from, from + len);
    const end = b.indexOf(0);
    return new TextDecoder('windows-1252').decode(end < 0 ? b : b.subarray(0, end));
  };
  const out: LegacyItem[] = [];
  for (let i = 0; i < E3_ITEM_COUNT; i++) {
    const o = i * 59;
    const u8 = (k: number) => t[o + k] ?? 0;
    const variety = v.getInt16(o, true);
    const level = v.getInt16(o + 2, true);
    const fullName = text(o + 19, 25);
    const blad = BLADBASE_ITEMS.get(fullName);
    const weapon = WEAPON_VARIETIES.has(variety);
    const e3Props = (u8(15) ? 1 : 0) | (u8(16) ? 4 : 0);
    out.push({
      variety, itemLevel: level, awkward: u8(4), bonus: u8(5),
      protection: u8(6) > 127 ? u8(6) - 256 : u8(6), charges: u8(7),
      type: weapon ? u8(8) : blad?.[4] ?? 0,
      magicUseType: weapon ? blad?.[2] ?? 0 : u8(8),
      graphicNum: u8(9),
      ability: blad ? blad[0] ?? 0 : E3_ABILITY_TO_LEGACY[u8(10)] ?? 0,
      abilityStrength: blad ? blad[1] ?? 0 : level,
      typeFlag: u8(11), isSpecial: 0, value: v.getInt16(o + 13, true), weight: u8(17),
      specialClass: 0, itemLoc: { x: 0, y: 0 }, fullName, name: text(o + 44, 15),
      treasClass: blad?.[3] ?? 0,
      // Identified and magic are E3's, and so is the curse: E3 has no curse
      // bit, and an item is cursed when its ability is 14 or 95 (the Dancing
      // Boots; `1070:1320` refuses to take either off). Five of its 14s have
      // no curse in bladbase. The Lodestone (129) is not cursed until it is
      // taken, when E3 makes it a 14 (`e3Taken`, `give_to_pc` `1070:01d1`).
      itemProperties: e3Props | (E3_CURSED.has(u8(10)) ? 16 : 0),
    });
  }
  return out;
}
