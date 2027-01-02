/**
 * Writes Exile 3 out as an unpacked v2 scenario tree, the layout of
 * `public/scenarios/<id>/` that the engine loads like any other scenario.
 *
 * Everything E3 keeps as data — terrain, the 90 outdoor zones as sectors,
 * the 200 towns, monsters, items, people, dialogue and shops — and the
 * encounters it keeps as code, transcribed town by town in `towns/` and
 * compiled into special nodes by `SpecBuilder` (`script.ts`).
 */

import { sightingScripts } from './towns/sightings';
import { readE3SaveDefaults } from './saveDefaults';
import { e3SaveDefaultsToJson } from '../../src/fileio/e3SaveDefaults';
import { e3JobStrings } from './jobs';
import { E3_JOB_TARGET_PERSONALITY } from '../../src/game/e3Jobs';
import { encodePng } from './png';
import { readE3Cursors, type E3Cursor } from './cursors';
import { convertItem, convertMonster, convertPresetField } from '../../src/fileio/legacy/convert';
import { buildItemSheet, buildMonsterSheets, buildTerrainSheets, e3TerrainPic } from './graphics';
import { readDialogs, readNeResources, readNeSegment, readSounds, readStringTable } from './ne';
import { E3_ZONES_HIGH, E3_ZONES_WIDE, readE3Outdoors, type E3Outdoor, type E3OutWandering } from './outdoor';
import { ItemAbil } from '../../src/data/item';
import { FieldType } from '../../src/data/fields';
import { DamageType } from '../../src/data/monster';
import { MonstAbil, MonstGen } from '../../src/data/monsterAbility';
import { decodeBmp, type Rgba } from '../../src/fileio/legacy/bmp';
import { PIC_CUSTOM_FULL } from '../../src/data/special';
import { BG_RECTS, E3_PATTERN_SLOTS } from '../../src/render/tiling';
import { E3_ABILITY_TO_LEGACY, E3_BREATH_RANGE, E3_BRIDGES, E3_RADIATE, E3_STASHES, E3_TERRAIN_COUNT, E3_TER_255_STANDINS, readE3HiddenEntrances, readE3HiddenTowns, readE3Crumbles, readE3ItemAbilities, readE3Unlocks, readE3Items, readE3Monsters, readE3PersonalityFaces, readE3RoadJoins, readE3Start, readE3StartItems, readE3Terrain, readE3Vehicles, vehicleNumbers, type E3StartItems, type E3TerrainType, type E3Vehicle } from './tables';
import { E3_TOWN_COUNT, readE3Towns, type E3CreatureStart, type E3PresetItem, type E3Town } from './town';
import { dialogueXml, esc, itemsXml, monstersXml, shopXml, specialItemXml } from './xmlWrite';
import { convertE3Talk, e3Text, readE3Talk, type E3Speaker } from './talk';
import { readE3ShopTables, standardShops } from './shops';
import { e3DayReached, e3Event, e3Flag } from './flags';
import { VILLAGE_SIZE, buildE3Village, ruinableBuildings, villageTemplate, type RuinableBuilding } from './village';
import { ENTRANCE_MARK_SPOT, e3SpotScript, type GroupNodes, type GroupScript, type KillScript, type PlaceScript, type SpotScript, type TalkScript } from './specials';
import { e3TalkStart } from './towns/talkStart';
import { GALE_TOWNS } from './towns/townStates';
import { e3MuteHail, e3MutePersonalities } from './towns/muteTalk';
import { e3GroupForced, e3GroupSteps } from './towns/encounters';
import { e3KillAfter, e3KillCase } from './towns/kills';
import { FORT_ENTRANCES, FORT_START_ZONE, town21 } from './towns/town21';
import { krizsan } from './towns/krizsan';
import { shayder } from './towns/shayder';
import { lorelei } from './towns/lorelei';
import { gale } from './towns/gale';
import { townEntryScript } from './towns/entry';
import { HOSTILE_SCRIPTS } from './towns/hostile';
import { POOL_SPOT, SLIME_POOLS, level2Timers, slimePit } from './towns/slimePit';
import { sanctifySpots, withSanctify } from './towns/sanctify';
import { towerOfMagi } from './towns/towerOfMagi';
import { filthFactory } from './towns/filthFactory';
import { castleTroglo } from './towns/castleTroglo';
import { cavesOfGiants } from './towns/cavesOfGiants';
import { level1Timers, shiftingFloors } from './towns/shiftingFloors';
import { DUNGEON_SCRIPTS, WOLF_PIT_ENTRANCES, agateTimers } from './towns/dungeons';
import { ARMY_CAMP_TOWERS } from './towns/zones';
import { DUNGEON2_SCRIPTS } from './towns/dungeons2';
import { VILLAGE_SCRIPTS } from './towns/villages';
import { newCotra } from './towns/newCotra';
import { tinraya } from './towns/tinraya';
import { PANTS_CLASS, rentarKeep } from './towns/rentarKeep';
import { sharimik } from './towns/sharimik';
import { ZONE_SCRIPTS } from './towns/zones';
import { e3NoteItems, e3NoteSteps, e3StampedItems, isE3NoteAbility } from './notes';
import { DAILY_FLAGS, KILL_SCRIPTS } from './towns/talkScripts';
import { dailyPlot } from './towns/plot';
import { townStatesXml } from './towns/townStates';
import { SpecBuilder, e3DialogPageTexts, partySpecItem, type ScriptSource, type Step } from './script';
import { BASIC_BUTTONS } from '../../src/game/specials/oneshot';
import type { SpecItem } from '../../src/data/quest';
import { e3SpecialItems } from './specItems';
import type { Shop } from '../../src/data/shop';

const ATTITUDE = ['docile', 'hostile-a', 'friendly', 'hostile-b'];
const BLOCKAGE = ['none', 'sight', 'monsters', 'move', 'move-and-shoot', 'move-and-sight'];
const LIGHTING = ['lit', 'dark', 'drains', 'none'];

/** Towns with a clock of their own (`TimerScript`). */
const TIMER_SCRIPTS = new Map([[32, level1Timers], [23, level2Timers], [46, agateTimers]]);
/** Town entrance markers for `start_locs[0..3]` (`loadTownMapData`). */
const ENTRANCE_MARK = ['v', '<', '^', '>'];

/** The towns whose own encounters are transcribed so far (E3-3). */
const TOWN_SCRIPTS = new Map<number, PlaceScript>([
  [21, town21], ...[0, 1, 2, 3].map((t): [number, PlaceScript] => [t, krizsan(t)]),
  ...[4, 5, 6, 7].map((t): [number, PlaceScript] => [t, shayder(t)]),
  ...[8, 9, 10, 11].map((t): [number, PlaceScript] => [t, sharimik(t)]),
  ...[12, 13, 14, 15].map((t): [number, PlaceScript] => [t, lorelei(t)]),
  ...[16, 17, 18, 19].map((t): [number, PlaceScript] => [t, gale(t)]),
  [22, slimePit(22)], [23, slimePit(23)],
  [24, towerOfMagi(24)], [25, towerOfMagi(25)],
  [26, filthFactory(26)], [27, filthFactory(27)],
  [28, castleTroglo(28)], [29, castleTroglo(29)],
  [30, cavesOfGiants(30)], [31, cavesOfGiants(31)],
  ...DUNGEON_SCRIPTS,
  ...DUNGEON2_SCRIPTS,
  ...VILLAGE_SCRIPTS,
  [42, newCotra],
  [35, tinraya(35)], [36, tinraya(36)],
  [38, rentarKeep(38)], [64, rentarKeep(64)],
  [32, shiftingFloors(32)], [33, shiftingFloors(33)], [60, shiftingFloors(60)], [108, shiftingFloors(108)],
]);

/** E3's special items: strings 1801 on, and the engine's limit too. */
const E3_SPECIAL_ITEMS = 50;

/**
 * What a flying party may cross: E3's outdoor move lets it onto a blocked
 * square of these terrains (`1010:7945`), the cave wall, mountains, water,
 * rocks, lava and pits. That is BoE's `fly_over`. Only the outdoors reads
 * it, as E3 flies only there. The rest of E3's flying is the engine's
 * (`src/game/e3Flight.ts`).
 */
const E3_FLY_OVER = new Set([0x16, ...range(0x18, 0x23), ...range(0x32, 0x40), 0x47, 0x4a, 0x4b, 0x56]);
function range(a: number, b: number): number[] {
  return Array.from({ length: b - a + 1 }, (_, i) => a + i);
}

/**
 * The monsters E3's `make_town_hostile` gets moving and alerts (1070:2455,
 * mobile and `active` 2), as the `hostile-movers` flag's list; the rest
 * turn hostile where they stand. Of these, 91 and 92 get the guard boost.
 */
const E3_HOSTILE_MOVERS = '12-20,91-98,149-154';

/**
 * Special items that show a town while the party holds them, the
 * `item-towns` flag's pairs: E3's per-turn code sets `can_find_town[78]`
 * (the Monastery of Madness) whenever special item 16, Foxfire's silver key,
 * is held (`10c0:69ff`, party+0x2c and party+0x84d3). The only such case.
 */
const E3_ITEM_TOWNS: [number, number][] = [[partySpecItem(0x2c), 78]];
const E3_BOOSTED_GUARDS = [91, 92];

/**
 * The towns that drain spell points, the `sp-drain` flag's list: the Tower
 * of Zkal's two levels (`10c0:7128`, `e3SpDrain.ts`).
 */
const E3_SP_DRAIN = [70, 71];

/**
 * The towns E3 enters with the dungeon sound (95) however they are lit:
 * `start_town_mode`'s list (`10d8:0526`–`05d1`). 200 is on it though no town
 * has that number.
 */
const E3_DUNGEON_SOUND = '22-23,25-33,35-38,44-47,50-79,86,200';

/** The game's string tables E3 has lines for (`strings/NAME.txt`). */
export const E3_STRING_OVERRIDES = ['help'];

/**
 * E3's opening pictures, which the engine has no sheet for: the Spiderweb
 * logo and the adventurers on the mountain (`1050:0257` and `:04b9`), shown
 * before the intro movie (`src/render/e3MovieScreen.ts`).
 */
export const E3_PICTURES: readonly [string, string][] = [['e3logo', 'SPIDLOGO.BMP'], ['e3start', 'START.BMP']];

/** The game sheets E3 replaces with its own: engine name → E3 file. */
export const E3_SHEET_OVERRIDES: readonly [string, string][] = [
  ['dlogpics', 'DLOGPICS.BMP'], ['talkportraits', 'TALKPORT.BMP'],
];

/**
 * E3's background patterns as a `pixpats` to lay over the game's: MIXED.BMP's
 * ten 64×64 patterns, `paint_pattern`'s `{32,168,96,232}` stepped 64 across
 * five and down two (1997 GRAPHUTL.CPP; E3 keeps the same rectangle at
 * `DS:1768`), each at its slot in `E3_PATTERN_SLOTS`, the rest transparent.
 */
function buildE3Patterns(read: E3Read): Rgba {
  const mixed = decodeBmp(read('MIXED.BMP'));
  const out: Rgba = { width: 320, height: 256, data: new Uint8ClampedArray(320 * 256 * 4) };
  E3_PATTERN_SLOTS.forEach((slot, k) => {
    const to = BG_RECTS[slot]!;
    const sx = 32 + 64 * (k % 5), sy = 168 + 64 * Math.floor(k / 5);
    for (let y = 0; y < 64; y++) {
      const from = ((sy + y) * mixed.width + sx) * 4;
      out.data.set(mixed.data.subarray(from, from + 64 * 4), ((to.top + y) * out.width + to.left) * 4);
    }
  });
  return out;
}

/**
 * E3's three panels on the right, which STATAREA.BMP holds one above the
 * other and 1997's `load_main_screen` (GRAPHICS.CPP:766) cuts apart: the
 * party's stats (rows 0-116), the items (116-260) and the transcript
 * (260-398, 256 wide) — OBoE's statarea, inventory and transcript. E3's are
 * light, with their labels painted in.
 */
export const E3_PANELS: readonly [string, number, number, number][] = [
  ['statarea', 0, 116, 271], ['inventory', 116, 260, 271], ['transcript', 260, 398, 256],
];

function e3Panels(read: E3Read): [string, Rgba][] {
  const all = decodeBmp(read('STATAREA.BMP'));
  return E3_PANELS.map(([name, top, bottom, width]) => {
    const img: Rgba = { width, height: bottom - top, data: new Uint8ClampedArray(width * (bottom - top) * 4) };
    for (let y = top; y < bottom; y++) {
      const from = (y * all.width) * 4;
      img.data.set(all.data.subarray(from, from + width * 4), (y - top) * width * 4);
    }
    return [name, img];
  });
}

/**
 * A dialog's picture tag `5_n` as a node's `[pic, pictype]`. The numbering is
 * 1997's `draw_dialog_graphic` (DLOGTOOL.CPP), which E3's (`1028:3856`)
 * shares: under 300 a terrain picture, 400–579 a monster sprite (E3 takes
 * a raw sprite index, under 180), 700 up a dialog picture, 1000 up a talking
 * face, 900 up one of the ten black-and-white maps and carvings, and 3600
 * up one of the eight province maps: each is a scenario sheet of its own
 * from `mapBase` (`e3MapSheets`), shown whole (PIC_CUSTOM_FULL, 111).
 */
export function e3DialogPic(tag: number, spritePic: Map<number, number>, mapBase = -1): [number, number] | undefined {
  if (tag < 240) return [e3TerrainPic(tag), 1];
  if (tag >= 400 && tag < 600) {
    const pic = spritePic.get(tag - 400);
    return pic === undefined ? undefined : [pic, 3];
  }
  if (tag >= 700 && tag < 800) return [tag - 700, 4];
  if (tag >= 1000 && tag < 1100) return [tag - 1000, 5];
  if (tag >= 900 && tag < 900 + E3_MAP_COUNT && mapBase >= 0) return [mapBase + tag - 900, PIC_CUSTOM_FULL];
  if (tag >= 3600 && tag < 3600 + E3_BIG_MAP_COUNT && mapBase >= 0) return [mapBase + E3_MAP_COUNT + tag - 3600, PIC_CUSTOM_FULL];
  return undefined;
}

/** How many of DLOGMAPS.BMP's 120×120 cells E3's dialogs use (`5_900`–`5_909`). */
const E3_MAP_COUNT = 10;

/**
 * BIGMAPS.BMP's 240×240 province maps, four across (`5_3600`–`5_3607`):
 * dialogs 950–957, which the special items 0–5 and 9 show (`specItems.ts`)
 * and the map to Black Halberd (954) is read from.
 */
const E3_BIG_MAP_COUNT = 8;

/**
 * DLOGMAPS.BMP, 1997's B&W graphic sheet (`draw_dialog_graphic`'s case 9:
 * 120×120 cells, three across), cut into one sheet a picture, then
 * BIGMAPS.BMP's province maps the same way.
 */
function e3MapSheets(read: E3Read): Rgba[] {
  const all = decodeBmp(read('DLOGMAPS.BMP'));
  const carvings = Array.from({ length: E3_MAP_COUNT }, (_, k) => {
    const x0 = 120 * (k % 3), y0 = 120 * Math.floor(k / 3);
    const data = new Uint8ClampedArray(120 * 120 * 4);
    for (let y = 0; y < 120; y++) {
      const from = ((y0 + y) * all.width + x0) * 4;
      data.set(all.data.subarray(from, from + 120 * 4), y * 120 * 4);
    }
    return { width: 120, height: 120, data };
  });
  const big = decodeBmp(read('BIGMAPS.BMP'));
  const provinces = Array.from({ length: E3_BIG_MAP_COUNT }, (_, k) => {
    const x0 = 240 * (k % 4), y0 = 240 * Math.floor(k / 4);
    const data = new Uint8ClampedArray(240 * 240 * 4);
    for (let y = 0; y < 240; y++) {
      const from = ((y0 + y) * big.width + x0) * 4;
      data.set(big.data.subarray(from, from + 240 * 4), y * 240 * 4);
    }
    return { width: 240, height: 240, data };
  });
  return [...carvings, ...provinces];
}

const XML_HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="no" ?>\n';

/**
 * A village's entry (`FUN_1040_1600`'s ruins): each building with a day of
 * its own falls to ruin once that day comes, and every one once the village
 * is overrun (its chop day; 1 or less, from the start). Each is its 8×8
 * square copied in from the village's ruins record (`copy-ter`).
 */
function villageRuinSteps(b: SpecBuilder, t: E3Town, record: number, buildings: RuinableBuilding[]): Step[] {
  const copy = (bd: RuinableBuilding) => b.copyTerrain(record, bd.x, bd.y, 8, 8);
  const own = buildings.filter((bd) => bd.day >= 0).map((bd) => b.ifE3DayReached(bd.day, bd.event, [copy(bd)]));
  if (t.townChopTime <= 0) return own;
  const all = buildings.map(copy);
  return [...own, ...(t.townChopTime <= 1 ? all : [b.ifE3DayReached(t.townChopTime, t.townChopKey, all)])];
}

/** A village's ruins record: its map only, hidden, never entered. */
function ruinTownXml(name: string): string {
  return `${XML_HEAD}<town boes="2.0.0">
    <size>${VILLAGE_SIZE}</size>
    <name>${esc(name)}</name>
    <bounds top="0" left="0" bottom="${VILLAGE_SIZE - 1}" right="${VILLAGE_SIZE - 1}" />
    <difficulty>0</difficulty>
    <lighting>lit</lighting>
    <flags>
        <hidden>true</hidden>
    </flags>
</town>
`;
}

/** One `.map` file: rows are y, columns x, with `marks` appended after a tile's number. */
function mapFile(terrain: number[][], size: number, marks: Map<string, string>): string {
  const rows: string[] = [];
  for (let y = 0; y < size; y++) {
    const cells: string[] = [];
    for (let x = 0; x < size; x++) cells.push(`${terrain[x]?.[y] ?? 0}${marks.get(`${x},${y}`) ?? ''}`);
    rows.push(cells.join(','));
  }
  return rows.join('\n') + '\n';
}

function addMark(marks: Map<string, string>, x: number, y: number, mark: string): void {
  const key = `${x},${y}`;
  marks.set(key, (marks.get(key) ?? '') + mark);
}

/**
 * E3's containers, the terrain list `FUN_1080_0a87` checks (DGROUP 0x1d80):
 * desk, chest, dresser, crystal box, case, box and body. Using one that
 * holds contained items opens it; BoE's `box` special does it on Look.
 */
const E3_CONTAINERS = new Set([155, 167, 174, 197, 199, 208, 209]);

/** A terrain's `<special>`: its E3 door behaviour, in BoE's terms. */
function specialXml(t: E3TerrainType, id: number, hiddenAs: Map<number, number>): string {
  const sp = t.special;
  // A bed (picture 143) shows the party asleep in it, picture 230: BoE 1997's
  // rule, which OBoE's legacy importer keeps as the BED special, and E3's
  // sheet has the same picture there.
  // E3 enters a town when the party's outdoor square is terrain 217–231
  // (`0xd8 < t && t < 0xe8`, exile3.c:4648) and one of the zone's town
  // entrances is there; BoE's `town` special is the same test. flag1 is what
  // a hidden town shows as (`readE3HiddenEntrances`). E3's table stops at
  // 228; it would read past it for 229–231, which no hidden town stands on,
  // so those show as themselves.
  // Right after, E3 refuses towns 8–20, 28–39, 51–79, 99–119 and 146+ while
  // `DS:3d3c` is clear, with "You need to be registered to enter."
  // (`1010:2231`, string `1010:0a3a`): the shareware lock, which a
  // registration key lifted (`1020:4f27`). Spiderweb has made the game free
  // to play, so the port plays it registered and leaves the lock out.
  const [type, f1, f2, f3] = !sp && id >= 217 && id <= 231 ? ['town', hiddenAs.get(id) ?? id, 0, 0]
    : E3_BRIDGES.has(id) ? ['bridge', -1, 0, 0]
    : !sp && E3_CONTAINERS.has(id) ? ['box', -1, 0, 0]
    : !sp && t.pic === 143 ? ['bed', e3TerrainPic(230), 0, 0]
    // Lava burns: the move code's arm for terrain 75 (`10c0:15ab`) is BoE's
    // DAMAGING, `get_ran(8,1,10)` fire (flag1 10 sides, flag2 8 dice, flag3
    // fire), sparing a party that flies, sails or is boarding a boat. Terrain
    // 76, the other "Lava", has no arm and never burns. The E3 wording and
    // order are the `lava` feature flag's. A creature crosses it if it is
    // immune to fire, as BoE's damaging ground lets one, and as E3's step
    // check does (`readE3MonsterRefusals`).
    : !sp && id === 75 ? ['dmg', 10, 8, DamageType.FIRE]
    // The squares a town creature won't step onto are E3's own list
    // (`readE3MonsterRefusals`), not its blockage 2, which a creature's step
    // never reads: the walk-through cave walls and the rune floors keep them
    // off, and floor 152 and the levers don't. Blockage 2 stays
    // BLOCK_MONSTERS, which BoE reads for the party's placement and boats, as
    // E3 does. Lava 76 keeps off only a creature that isn't immune to fire:
    // flag1 is that damage type, which the engine reads under `lava` =
    // `exile3` (-1 for none).
    : !sp && t.monstRefuses ? ['monst-block', id === 76 ? DamageType.FIRE : -1, 0, 0]
    : !sp ? ['none', -1, 0, 0]
    : sp.kind === 'sign' ? ['sign', 0, 0, 0]
    : sp.kind === 'belt' ? ['belt', sp.dir, 0, 0]
    : sp.kind === 'step-change' ? ['step-change', sp.to, sp.sound, 0]
    : sp.kind === 'use-change' ? ['use-change', sp.to, sp.sound, 0]
    // BoE's `unlock`: flag2 is the difficulty, 5 and up beyond picking.
    // flag3 is E3's bash limit, under the `bash` = `exile3` flag: E3's bash
    // (`10d8:4224`) breaks the lock at or under 25, or 10 for the basalt door
    // (121), and never for the doors past picking. E3's pick
    // (`FUN_10d8_3f67`) is the `pick-lock` = `exile3` flag's: flag2 only
    // says whether the door can be picked at all. E3's Unlock spell goes by
    // its own table, the `unlock` flag (`readE3Unlocks`), not by flag2.
    : ['unlock', sp.to, sp.pickable ? 1 : 10, !sp.pickable ? 0 : id === 121 ? 10 : 25];
  return `        <special>
            <type>${type}</type>
            <flag>${f1}</flag>
            <flag>${f2}</flag>
            <flag>${f3}</flag>
        </special>`;
}

/**
 * Terrains that turn into one another: E3's lever (`FUN_10e0_0a49` flips 243
 * and 244), which BoE's TOWN_LEVER does through `transform`.
 */
const TRANSFORM = new Map<number, number>([[243, 244], [244, 243]]);

/**
 * E3's roads, by the terrain each is drawn over: cave floor, grass and hills.
 * Their pictures are that ground with only the hub of a road on it, and the
 * arms joining neighbouring roads are drawn in code, as BoE 1997's `place_road`
 * draws them for its own road terrains 202–204 (GRAPHICS.CPP:2164), which are
 * the same three grounds. So they convert as the legacy importer converts
 * BoE's: the terrain keeps its number and takes the plain ground's picture,
 * and every square of it gets the engine's road field, which draws hub and
 * arms. What an arm reaches into is E3's own list (`readE3RoadJoins`),
 * given to the engine as the feature flag `road-joins`.
 */
const E3_ROADS = new Map<number, number>([[232, 0], [233, 2], [234, 36]]);

/** The road field's mark on every road square of a map. */
function addRoadMarks(marks: Map<string, string>, terrain: number[][], size: number): void {
  for (let x = 0; x < size; x++) {
    for (let y = 0; y < size; y++) {
      if (E3_ROADS.has(terrain[x]?.[y] ?? -1)) addMark(marks, x, y, `&${FieldType.SPECIAL_ROAD}`);
    }
  }
}

/**
 * Terrain 255 is a different terrain in each town that has it, and the
 * engine's terrains are global, so each kind is a terrain of its own.
 *
 * - **Its blockage is not the table's:** E3's town loader sets
 *   `blockage[255]` (`DS:1d7d`), 4 (stops movement and missiles) in 22, 23
 *   and 46 and 5 (stops sight too) in the rest (10d8:04b8–04c9; 1040:0a04
 *   does the same for a loaded game).
 * - **Nor is its picture** (`terrain_pic[255]`, 226, the slime pool). The
 *   town drawing code (`1050:43ff`, the 255 arm of the switch at
 *   `1050:4237`) picks it by town: 226 in the Slime Pit and the Agate
 *   Tower, 228 (a heap of trash) in the Filth Factory and the roaches'
 *   lair, 231 (a red barrier) in Castle Troglo, the caves of the Giants and
 *   the tunnels by them, and 229 in the Tower of Shifting Floors, Rentar-
 *   Ihrno's keep and the New Factory, but 217 (machinery) in the tower's
 *   first floor (32) under a conveyor belt (247–250, the square to the
 *   north). The cache loader asks for the same pictures (`1050:2ae8`).
 *
 * So 255 is the see-through slime pool, and each of the other pictures is a
 * stand-in after the table that blocks sight (`E3_TER_255_STANDINS`). The
 * picture under a belt is chosen as the town is converted: E3 decides it
 * as it draws, so a belt moved later would change it there and not here.
 */
const TER_255_SEE_THROUGH = new Set([22, 23, 46]);
const TER_255_PICS = new Map<number, number>([
  ...[22, 23, 46].map((t): [number, number] => [t, 226]),
  ...[26, 27, 92].map((t): [number, number] => [t, 228]),
  ...[28, 29, 30, 31, 54, 103, 104].map((t): [number, number] => [t, 231]),
  ...[32, 33, 38, 60, 63, 108].map((t): [number, number] => [t, 229]),
]);
const TER_255_UNDER_BELT = 217;

function withTer255(types: E3TerrainType[]): E3TerrainType[] {
  const t = types[255]!;
  return [...types.slice(0, 255), { ...t, blockage: 4 }, ...E3_TER_255_STANDINS.map((pic) => ({ ...t, pic, blockage: 5 }))];
}

/** Town `town`'s map as the engine gets it, with terrain 255 as the loader set it. */
function townTer255(town: number, terrain: number[][]): number[][] {
  const has = terrain.some((col) => col.includes(255));
  const townPic = TER_255_PICS.get(town);
  if (has && townPic === undefined) throw new Error(`town ${town} has terrain 255 but the loader never sets its blockage`);
  if (!has || TER_255_SEE_THROUGH.has(town)) return terrain;
  const belt = (t: number | undefined) => t !== undefined && t >= 247 && t <= 250;
  return terrain.map((col, x) => col.map((t, y) => {
    if (t !== 255) return t;
    const pic = town === 32 && belt(terrain[x]?.[y - 1]) ? TER_255_UNDER_BELT : townPic!;
    return E3_TERRAIN_COUNT + E3_TER_255_STANDINS.indexOf(pic);
  }));
}

/**
 * Exile 3's four kinds of slime (138–141): its town loader stains the
 * square of each one alive as the town is entered (`10d8:17a9`, the
 * session's `slimeStains`).
 */
const E3_SLIMES = [138, 139, 140, 141];

/**
 * Exile 3's swamps, which its move code handles itself (`10c0:16a0`, the
 * session's `e3Swamp`): the cave swamp, where Cave Lore wards off the poison,
 * and the surface one, where Woodsman does. E3's `move_sound` (`1030:0af2`)
 * plays no footstep on either — the arm's squelch is their only sound.
 */
export const E3_SWAMPS = { caveLore: 88, woodsman: 90 } as const;
const SILENT_STEPS = new Set<number>([E3_SWAMPS.caveLore, E3_SWAMPS.woodsman]);
/**
 * The rest of E3's `move_sound`: a crunch (47) on hills (37) and the six
 * rubbles (79–81, 97–99), a squelch (55) on the pile of filth (210), and a
 * footstep everywhere else. Until 2026-10-07 every one was a footstep.
 */
const CRUNCH_STEPS = new Set<number>([37, 79, 80, 81, 97, 98, 99]);
const SQUISH_STEPS = new Set<number>([210]);
const stepSound = (id: number): string =>
  SILENT_STEPS.has(id) ? 'none' : CRUNCH_STEPS.has(id) ? 'crunch' : SQUISH_STEPS.has(id) ? 'squish' : 'step';

/**
 * Exile 3's waterfall, which its outdoor move handles itself (`1010:7c2e`,
 * the session's `e3Waterfalls`): a boat that ends a move with this terrain
 * just south of it goes over, two squares south. The terrain itself is
 * left as it is, with no special; the `waterfall` flag names it.
 */
export const E3_WATERFALL = 77;

/**
 * Where Exile 3's Options › Add a New PC works (`10e8:0f74`): in town mode,
 * with a slot free, and only in Fort Emergence — `cmp [town_num], 0x15` at
 * `10e8:0fc9` — where BoE asks for a tavern, which no E3 town has. Anywhere
 * else it says the literal at `10e8:0d28`. The `add-pc` =
 * `exile3:<town>:<refusal>` flag carries both.
 */
export const E3_ADD_PC_TOWN = 21;
const E3_ADD_PC_REFUSAL: [number, number] = [0x10e8, 0x0d28];

function terrainXml(types: E3TerrainType[], hiddenAs: Map<number, number>): string {
  const out = [XML_HEAD, '<terrains boes="2.0.0">\n'];
  types.forEach((t, id) => {
    const ground = E3_ROADS.get(id);
    const pic = e3TerrainPic(ground === undefined ? t.pic : types[ground]!.pic);
    out.push(`    <terrain id="${id}">
        <name>${esc(t.name)}</name>
        <pic>${pic}</pic>
        <map>${pic}</map>
        <blockage>${BLOCKAGE[t.blockage] ?? 'none'}</blockage>
        <transform>${TRANSFORM.get(id) ?? id}</transform>
        <fly>${E3_FLY_OVER.has(id)}</fly>
        <boat>${t.boat}</boat>
        <ride>${t.blockage < 3}</ride>
        <archetype>false</archetype>
        <light>0</light>
        <step-sound>${stepSound(id)}</step-sound>
        <trim>none</trim>
        <ground>0</ground>
        <trim-for>-1</trim-for>
        <arena>${t.arena}</arena>
${specialXml(t, id, hiddenAs)}
    </terrain>
`);
  });
  out.push('</terrains>\n');
  return out.join('');
}

function isUnusedLoc(l: { x: number; y: number }): boolean {
  // E3 leaves unused entries at (0,0); nothing real sits on a zone's corner.
  return l.x === 0 && l.y === 0;
}

/**
 * The signs with something written on them: location `k` reads string
 * `first + k` (zone `z`'s from `zoneSignBase(z)`, town `t`'s from
 * 30005 + 20t).
 */
function signs(locs: { x: number; y: number }[], strings: Map<number, string>, first: number): { k: number; x: number; y: number; text: string }[] {
  return locs.flatMap((l, k) => {
    const text = strings.get(first + k);
    return isUnusedLoc(l) || !text ? [] : [{ k, x: l.x, y: l.y, text: e3Text(text) }];
  });
}

function signXml(s: { k: number; text: string }): string {
  return `    <sign id="${s.k}">${esc(s.text)}</sign>\n`;
}

function areaXml(r: { top: number; left: number; bottom: number; right: number }, name: string): string {
  return `    <area top="${r.top}" left="${r.left}" bottom="${r.bottom}" right="${r.right}">${esc(name)}</area>\n`;
}

/**
 * A zone's monster group: `<wandering>` ones turn up at random, and
 * `<encounter>` ones are placed by scripts. Its script and message are the
 * three nodes (`towns/encounters.ts`).
 */
function outGroupXml(tag: 'wandering' | 'encounter', g: E3OutWandering, nodes: GroupNodes): string {
  const [, end1 = 0, end2 = 0] = g.words;
  const sdf = end1 > 0 && end2 > 0 ? e3Flag(end1, end2) : [-1, -1];
  const monsters = [
    ...g.monst.map((m) => `        <monster>${m}</monster>\n`),
    ...g.friendly.map((m) => `        <monster friendly="true">${m}</monster>\n`),
  ].join('');
  return `    <${tag} can-flee="${g.gap[0] === 1 ? 'false' : 'true'}" force="${e3GroupForced(g)}">
${monsters}        <onmeet>${nodes.meet}</onmeet>
        <onwin>${nodes.win}</onwin>
        <onflee>${nodes.flee}</onflee>
        <sdf x="${sdf[0]}" y="${sdf[1]}" />
    </${tag}>
`;
}

/**
 * Where zone `z`'s sign strings start. The zones sit ten to a 300-string
 * block (`block*300 + i`, the fetch every E3 message goes through), twenty
 * strings each, from block 90 — so a block's last hundred are empty, and
 * zone 82's signs are at 29441, not 28641. This was `27001 + 20z` until
 * 2026-09-30, which is right for zones 0–9 only: everywhere else a sign
 * read another zone's text or the table's "Sign" filler (the ford by Delan
 * said "Sign" instead of "FORD HERE"). Pinned by content: zone 12's seven
 * sign spots get block 17's seven strings (the Burma-Shave run), zone 89,
 * the start, gets "FORT EMERGENCE", and every zone's text names its own
 * towns.
 */
export function zoneSignBase(z: number): number {
  return 90 * 300 + Math.floor(z / 10) * 300 + (z % 10) * 20 + 1;
}

function zoneSigns(z: E3Outdoor, zone: number, strings: Map<number, string>) {
  return signs(z.signLocs, strings, zoneSignBase(zone));
}

function specStringsXml(script: SpotScript): string {
  return script.strings.map((str, i) => `    <string id="${i}">${esc(str)}</string>\n`).join('');
}

function sectorXml(z: E3Outdoor, zone: number, strings: Map<number, string>, script: SpotScript): string {
  const areas = z.infoRect
    .map((r, i) => ({ r, name: z.areaNames[i] ?? '' }))
    .filter((a) => a.name !== '')
    .map((a) => areaXml(a.r, a.name));
  const groups = [
    ...z.specialEnc.map((g, k) => outGroupXml('encounter', g, script.groups[k]!)),
    ...z.wandering.map((g, k) => outGroupXml('wandering', g, script.groups[z.specialEnc.length + k]!)),
  ];
  return `${XML_HEAD}<sector boes="2.0.0">\n    <name>${esc(z.name)}</name>\n${groups.join('')}${areas.join('')}${zoneSigns(z, zone, strings).map(signXml).join('')}${specStringsXml(script)}</sector>\n`;
}

function sectorMap(z: E3Outdoor, zone: number, strings: Map<number, string>, script: SpotScript): string {
  const marks = new Map<string, string>();
  z.exitLocs.forEach((l, i) => {
    const dest = z.exitDests[i] ?? -1;
    if (!isUnusedLoc(l) && dest >= 0 && dest < E3_TOWN_COUNT) addMark(marks, l.x, l.y, `@${dest}`);
  });
  for (const s of zoneSigns(z, zone, strings)) addMark(marks, s.x, s.y, `!${s.k}`);
  z.wanderingLocs.forEach((l, k) => { if (!isUnusedLoc(l)) addMark(marks, l.x, l.y, `*${k}`); });
  for (const m of script.marks) addMark(marks, m.x, m.y, `:${m.node}`);
  addRoadMarks(marks, z.terrain, 48);
  return mapFile(z.terrain, 48, marks);
}

/**
 * A town's difficulty: the second string of its block, read as a number and
 * held to 0–150, as E3's town loader does (`10d8:2089`–`20db`). It is
 * `1160:0002`, which E3 reads in lock picking, bashing, traps and the chance
 * of wandering monsters. 39 towns have the editor's "Diff" there; E3 parses
 * that into an uninitialised word, taken here as 0.
 */
export function townDifficulty(strings: Map<number, string>, t: number): number {
  const n = parseInt(strings.get(30002 + 20 * t) ?? '', 10);
  return Number.isFinite(n) ? Math.max(0, Math.min(150, n)) : 0;
}

function townName(strings: Map<number, string>, t: number): string {
  // Each town has a 20-string block from 30001; the first is its name.
  const name = strings.get(30001 + 20 * t);
  return name && name !== 'Name' ? name : `Town ${t}`;
}

function townSize(t: E3Town): number {
  // Villages (records 120+) are built as medium towns (`town_size` 1).
  return t.kind === 'large' ? 64 : t.kind === 'small' ? 32 : 48;
}

/** A town's creatures: the record's own, or a village's. Empty slots have number 0. */
function townCreatures(t: E3Town): E3CreatureStart[] {
  return t.village ? t.village.creatures : t.creatures;
}

/**
 * A creature's `time_flag`, from the town loader's switch (`10d8:0d36`),
 * which is BoE 1997's (TOWN.CPP:314) with the day and event packed into one
 * int16 (`E3CreatureStart.timeCode`).
 */
function creatureTimeXml(c: E3CreatureStart): string {
  const day = (tag: string) => {
    const t = e3DayReached(c.timeCode % 1000, Math.floor(c.timeCode / 1000));
    return `        <time type="${tag}">\n            <day>${t.day}</day>\n${t.event ? `            <event>${t.event}</event>\n` : ''}        </time>\n`;
  };
  // 7 and 8 compare the day with the event's key time directly.
  const event = (tag: string) =>
    `        <time type="${tag}">\n            <event>${e3Event(Math.floor(c.timeCode / 1000))}</event>\n        </time>\n`;
  switch (c.timeFlag) {
    case 1: return day('after-day');
    case 2: return day('until-day');
    // 4–6: one of three places on a rota. The engine's rota turns by the
    // day where E3's (and BoE 1997's) turns every 1,000 ticks of age, and
    // the engine numbers the three C, A, B; the tags follow the legacy
    // importer's mapping (`convertTownperson`).
    case 4: return '        <time type="travel-b" />\n';
    case 5: return '        <time type="travel-c" />\n';
    case 6: return '        <time type="travel-a" />\n';
    case 7: return event('after-event');
    case 8: return event('until-event');
    // 9: only there once the town has been overrun (its `<chop>`).
    case 9: return '        <time type="after-death" />\n';
    // 3 (on its day, turn hostile and become monster `extra1`) is used by no
    // creature E3 ships.
    default: return '';
  }
}

function creatureXml(c: E3CreatureStart, id: number, personality: number, onKill = -1, face?: number, onTalk = -1): string {
  // `spec1`/`spec2` is the creature's death flag: END_DIE sets it, and a town
  // loading leaves out anyone whose flag is set (`10d8:` town setup, which
  // skips row 0 and 200 up). 200–204 are creatures a script brings in
  // (`FUN_1090_4053`, `SpecBuilder.bringIn`): the loader leaves them absent
  // (`10d8:0d36`), which is what an encounter code does.
  const sdf = c.spec1 > 0 && c.spec1 < 200 && c.spec2 < 10 ? e3Flag(c.spec1, c.spec2) : null;
  const code = c.spec1 >= 200 && c.spec1 < 205 ? c.spec1 : 0;
  return `    <creature id="${id}">
        <type>${c.number}</type>
        <attitude>${ATTITUDE[c.startAttitude] ?? 'docile'}</attitude>
        <mobility>${c.mobile}</mobility>
${sdf ? `        <sdf x="${sdf[0]}" y="${sdf[1]}" />\n` : ''}${code ? `        <encounter>${code}</encounter>\n` : ''}${creatureTimeXml(c)}${face ? `        <face>${face - 1}</face>\n` : ''}        <personality>${personality}</personality>
${onKill >= 0 ? `        <onkill>${onKill}</onkill>\n` : ''}${onTalk >= 0 ? `        <ontalk>${onTalk}</ontalk>\n` : ''}    </creature>
`;
}

/**
 * When a town is overrun: E3's villages fall to the monsters on a day unless
 * a plot event comes first (the town loader, `10d8:0f51`), and any town is
 * "cleaned out" once more than `max_num_monst` of its creatures are killed.
 * E3's thrash (`10d8:1057`) is both 1997 builds' exactly: the overrun spares
 * the town's hostile creatures (attitude odd) and brings in its
 * `after-death` ones, the kill count must pass the limit, and nothing says
 * "abandoned". The engine follows 1997 there (DIVERGENCES.md §14).
 */
function chopXml(t: E3Town): string {
  const attrs: string[] = [];
  if (t.townChopTime > 0) {
    const d = e3DayReached(t.townChopTime, t.townChopKey);
    attrs.push(`day="${d.day}"`);
    if (d.event) attrs.push(`event="${d.event}"`);
  }
  attrs.push(`kills="${t.maxNumMonst}"`);
  return `        <chop ${attrs.join(' ')} />\n`;
}

function townSigns(t: E3Town, strings: Map<number, string>) {
  const size = townSize(t);
  return signs(t.signLocs, strings, 30005 + 20 * t.number).filter((s) => s.x < size && s.y < size);
}

/**
 * What a town's XML needs from the tables built beside it. A preset item is
 * laid down as E3's town loader lays it down (`10d8:1531`). Its
 * `ability`, when not -1, is gold's or food's amount and any other item's
 * ability byte (+10), which for a book, note or map says which one it is
 * (`notes.ts`); `charges`, when not 0, replaces the item's own. The engine's
 * preset has one number, `<charges>`, which it reads as gold's and food's
 * amount, so the ability goes there for those and E3's charges otherwise.
 * A preset that gives some other item an ability of its own (six: a Book
 * 65, Iron Gauntlets and a Crude Buckler 14, Robes 16, razordisks 65 and
 * 92) names an item made for it (`e3StampedItems`).
 */
interface TownTables {
  type(p: E3PresetItem): number;
  charges(p: E3PresetItem): number;
  /** Whether town `t` starts off the map (`readE3HiddenTowns`). */
  hidden(t: number): boolean;
  /** The face E3's talk screen gives personality `p` over its monster's, 1-based (`readE3PersonalityFaces`). */
  face(p: number): number | undefined;
  /** The engine's small-talk personality for an E3 personality that never talks (`towns/muteTalk.ts`). */
  mute(p: number): number | undefined;
}

/**
 * The town's `exit_locs` as BoE's `<exit>`s: E3 keeps them north, south,
 * east, west, and an x below 1 is unused (`FUN_10d8_252b`). Both engines
 * read them in the zone the party is in.
 */
function exitsXml(t: E3Town): string {
  const [n, s, e, w] = t.exitLocs;
  return ([['n', n], ['w', w], ['s', s], ['e', e]] as const)
    .filter(([, l]) => l && l.x >= 1)
    .map(([dir, l]) => `    <exit dir="${dir}" x="${l!.x}" y="${l!.y}" />\n`).join('');
}

function townXml(t: E3Town, name: string, personalityOf: Map<string, number>, strings: Map<number, string>, script: SpotScript, tables: TownTables): string {
  const size = townSize(t);
  const r = t.village ? { top: 0, left: 0, bottom: size - 1, right: size - 1 } : t.inTownRect;
  const creatures = townCreatures(t)
    .map((c, i) => (c.number > 0
      ? creatureXml(c, i, tables.mute(c.personality) ?? personalityOf.get(`${t.number}:${i}`) ?? -1,
        script.kills[i], tables.face(c.personality), script.talks[i])
      : '')).join('');
  const items = t.presetItems.map((p, i) => (p.itemCode < 0 ? '' : `    <item id="${i}">
        <type>${tables.type(p)}</type>
        <charges>${tables.charges(p)}</charges>
        <always>${p.alwaysThere !== 0}</always>
        <property>${p.property !== 0}</property>
        <contained>${p.contained !== 0}</contained>
    </item>
`)).join('');
  // A town's four wandering groups, kept in place: the engine picks one at
  // random, so an empty one still counts.
  const wandering = t.wandering.some((g) => g.some((m) => m > 0))
    ? t.wandering.map((g) => `    <wandering>\n${g.map((m) => `        <monster>${m}</monster>\n`).join('')}    </wandering>\n`).join('')
    : '';
  const rooms = t.roomRects.map((r, i) => (t.roomNames[i] ? areaXml(r, t.roomNames[i]!) : '')).join('');
  return `${XML_HEAD}<town boes="2.0.0">
    <size>${size}</size>
    <name>${esc(name)}</name>
    <bounds top="${r.top}" left="${r.left}" bottom="${r.bottom}" right="${r.right}" />
${exitsXml(t)}    <difficulty>${townDifficulty(strings, t.number)}</difficulty>
    <lighting>${LIGHTING[t.lighting] ?? 'lit'}</lighting>
${script.entry >= 0 ? `    <onenter condition="alive">${script.entry}</onenter>\n    <onenter condition="dead">${script.entryDead}</onenter>\n` : ''}${script.hostile >= 0 ? `    <onoffend>${script.hostile}</onoffend>\n` : ''}${script.timers.map((tm) => `    <timer freq="${tm.freq}">${tm.node}</timer>\n`).join('')}    <flags>
${chopXml(t)}${tables.hidden(t.number) ? '        <hidden>true</hidden>\n' : ''}    </flags>
${wandering}${items}${creatures}${rooms}${townSigns(t, strings).map(signXml).join('')}${specStringsXml(script)}</town>
`;
}

function townMap(
  t: E3Town, terrain: number[][], strings: Map<number, string>, script: SpotScript,
  vehicles: { boats: E3Vehicle[]; horses: E3Vehicle[] },
): string {
  const size = townSize(t);
  const marks = new Map<string, string>();
  const inside = (l: { x: number; y: number }) => l.x >= 0 && l.x < size && l.y >= 0 && l.y < size;
  t.startLocs.forEach((l, i) => {
    if (inside(l)) addMark(marks, l.x, l.y, ENTRANCE_MARK[i] ?? '');
  });
  t.presetItems.forEach((p, i) => {
    if (p.itemCode >= 0 && inside(p.loc)) addMark(marks, p.loc.x, p.loc.y, `@${i}`);
  });
  for (const f of t.presetFields) {
    const field = f.fieldType > 0 ? convertPresetField({ fieldLoc: f.loc, fieldType: f.fieldType }) : null;
    if (field && inside(f.loc)) addMark(marks, f.loc.x, f.loc.y, `&${field.type}`);
  }
  townCreatures(t).forEach((c, i) => {
    if (c.number > 0 && inside(c.startLoc)) addMark(marks, c.startLoc.x, c.startLoc.y, `$${i}`);
  });
  for (const s of townSigns(t, strings)) addMark(marks, s.x, s.y, `!${s.k}`);
  t.wanderingLocs.forEach((l, k) => { if (!isUnusedLoc(l) && inside(l)) addMark(marks, l.x, l.y, `*${k}`); });
  for (const m of script.marks) if (inside(m)) addMark(marks, m.x, m.y, `:${m.node}`);
  // Vehicles are renumbered (`vehicleNumbers`; the map's are one more), and
  // scripts name E3's through the same table. `H`/`B` is someone else's.
  const vehicleMarks = (list: E3Vehicle[], own: string, theirs: string) => {
    const number = vehicleNumbers(list);
    list.forEach((v, k) => {
      const n = number[k]!;
      if (n >= 0 && v.town === t.number && inside(v.loc)) addMark(marks, v.loc.x, v.loc.y, `${v.property ? theirs : own}${n + 1}`);
    });
  };
  vehicleMarks(vehicles.boats, 'b', 'B');
  vehicleMarks(vehicles.horses, 'h', 'H');
  addRoadMarks(marks, terrain, size);
  return mapFile(terrain, size, marks);
}

/**
 * The events journal's entries (`FUN_1008_3780`): entry `e` is string
 * `5100 + e`, and E3 adds 1 to 0x22. Indexed by entry, so a `journal` node's
 * `ex1a` is E3's own number.
 */
export const E3_JOURNAL_ENTRIES = 0x22;
function e3JournalStrings(str: (id: number) => string): string[] {
  return Array.from({ length: E3_JOURNAL_ENTRIES + 1 }, (_, e) => (e === 0 ? '' : str(5100 + e)));
}

/**
 * A town's kill scripts: the town's own (`KILL_SCRIPTS`), then E3's
 * `kill_monst` cases for the creature's `spec1`/`spec2` (`towns/kills.ts`).
 */
function townKillScript(town: number, creatures: E3CreatureStart[]): KillScript {
  const own = KILL_SCRIPTS.get(town);
  return (b, slot) => {
    const c = creatures[slot];
    if (!c || c.number <= 0) return null;
    const boss = e3KillCase(b, town, c.spec1, c.spec2);
    const after = e3KillAfter(b, c.spec1);
    if (!own && !boss && !after.length) return null;
    const key = boss || after.length ? `${c.spec1}:${c.spec2}` : '';
    return { key, steps: [...own?.(b) ?? [], ...boss ?? [], ...after] };
  };
}

/**
 * A town's HAIL specials: E3's personality swaps (`towns/talkStart.ts`), and
 * the Anama, who never talk (`towns/muteTalk.ts`).
 */
function townTalkScript(creatures: E3CreatureStart[], exeString: (seg: number, off: number) => string): TalkScript {
  return (b, slot) => {
    const c = creatures[slot];
    if (!c || c.number <= 0) return null;
    const swap = e3TalkStart(b, c.personality, slot);
    // Keyed by slot too where the steps test the creature's own attitude.
    if (swap) return { key: `${c.personality}:${slot}`, steps: swap };
    // Tests the creature's own attitude, so one node per slot.
    const mute = e3MuteHail(b, slot, c.personality, exeString);
    return mute ? { key: `${c.personality}:${slot}`, steps: mute } : null;
  };
}

function scenarioXml(
  start: { town: number; loc: { x: number; y: number } },
  outStart: { sector: { x: number; y: number }; loc: { x: number; y: number } },
  shops: Shop[], specialItems: SpecItem[], specStrings: string[], newDay: number, roadJoins: number[],
  jobBase: number, skribbane: number[], journal: string[], cursors: E3Cursor[], townCount: number, uranium: number, crushed: number, escort: number,
  crumbles: number[], amuletNode: number, unlocks: string, startItems: E3StartItems, addPcRefusal: string,
  startSpells: { mage: Uint8Array; priest: Uint8Array },
): string {
  // The first thirty of each school a new PC knows (`giveE3StartSpells`).
  const known = (b: Uint8Array): string => [...b].flatMap((v, i) => (v ? [i] : [])).join(',');
  return `${XML_HEAD}<scenario boes="2.0.0">
    <title>Exile III: Ruined World</title>
    <icon>0</icon>
    <id>exile3</id>
    <version>0.1.0</version>
    <language>en-US</language>
    <author>
        <name>Jeff Vogel</name>
        <email>Spiderweb Software. Converted from vendor/exile3/EXL3INST.EXE by tools/e3convert.</email>
    </author>
    <feature-flags>
        <use-special-spots>exile3</use-special-spots>
        <town-spots>exile3</town-spots>
        <belts>exile3</belts>
        <outdoor-arena>exile3</outdoor-arena>
        <road-joins>${roadJoins.join(',')}</road-joins>
        <job-boards>exile3:${jobBase}</job-boards>
        <skribbane>exile3:${skribbane.join(',')}</skribbane>
        <uranium>exile3:${uranium}</uranium>
        <item-towns>exile3:${E3_ITEM_TOWNS.map(([i, t]) => `${i}>${t}`).join(',')}</item-towns>
        <moving-walls>exile3:${crushed}:54,71</moving-walls>
        <escort>exile3:${escort}:${GALE_TOWNS.join(',')}</escort>
        <sp-drain>exile3:${E3_SP_DRAIN.join(',')}</sp-drain>
        <trap>exile3</trap>
        <alchemy>exile3</alchemy>
        <balm>exile3</balm>
        <monster-sightings>exile3</monster-sightings>
        <reloaded-town>exile3</reloaded-town>
        <hostile-movers>${E3_HOSTILE_MOVERS}</hostile-movers>
        <town-timers>repeat</town-timers>
        <inn>exile3</inn>
        <lava>exile3</lava>
        <swamp>exile3:${E3_SWAMPS.caveLore},${E3_SWAMPS.woodsman}</swamp>
        <slime-stains>exile3:${E3_SLIMES.join(',')}</slime-stains>
        <waterfall>exile3:${E3_WATERFALL}</waterfall>
        <add-pc>exile3:${E3_ADD_PC_TOWN}:${esc(addPcRefusal)}</add-pc>
        <start-items>exile3:${startItems.bySpecies.flat().join(',')};${startItems.bonus.join(',')}</start-items>
        <start-spells>exile3:${known(startSpells.mage)};${known(startSpells.priest)}</start-spells>
        <backgrounds>exile3</backgrounds>
        <message-pics>exile3</message-pics>
        <message-sounds>exile3</message-sounds>
        <bash>exile3</bash>
        <room-descriptions>exile3</room-descriptions>
        <once>exile3</once>
        <gifts>exile3</gifts>
        <group-scripts>exile3</group-scripts>
        <explode-spots>exile3</explode-spots>
        <pick-lock>exile3</pick-lock>
        <crumble>exile3:${crumbles.join(',')}</crumble>
        <unlock>exile3:${unlocks}</unlock>
        <special-items>exile3:${amuletNode}</special-items>
        <traits>exile3</traits>
        <disease>exile3</disease>
        <summons>exile3</summons>
        <monster-sp>exile3</monster-sp>
        <radiate>exile3</radiate>
        <dungeon-sound>${E3_DUNGEON_SOUND}</dungeon-sound>
        <start-sound>none</start-sound>
        <start-journal>1</start-journal>
        <secret-doors>101,118,133</secret-doors>
        <search>exile3</search>
        <cursors>${cursors.map((c) => `${c.name}:${c.hotspot.x}:${c.hotspot.y}`).join(',')}</cursors>
    </feature-flags>
    <text>
        <teaser>The surface world is dying. Find out why.</teaser>
        <teaser>Spiderweb's 1997 game, converted from its own installer. Its quests are still being transcribed, a town at a time.</teaser>
    </text>
    <ratings>
        <content>G</content>
        <difficulty>2</difficulty>
    </ratings>
    <flags>
        <adjust-difficulty>false</adjust-difficulty>
        <legacy>false</legacy>
        <custom-graphics>true</custom-graphics>
    </flags>
    <creator>
        <type>oboe</type>
        <version>2.0.0</version>
    </creator>
    <game>
        <num-towns>${townCount}</num-towns>
        <out-width>${E3_ZONES_WIDE}</out-width>
        <out-height>${E3_ZONES_HIGH}</out-height>
        <start-town>${start.town}</start-town>
        <town-start x="${start.loc.x}" y="${start.loc.y}" />
        <outdoor-start x="${outStart.sector.x}" y="${outStart.sector.y}" />
        <sector-start x="${outStart.loc.x}" y="${outStart.loc.y}" />
${shops.map(shopXml).join('')}${specialItems.map(specialItemXml).join('')}        <timer freq="3700">${newDay}</timer>
${townStatesXml()}${specStrings.map((str, i) => `        <string id="${i}">${esc(str)}</string>\n`).join('')}${journal.map((str, i) => (str ? `        <journal id="${i}">${esc(str)}</journal>\n` : '')).join('')}${E3_STASHES.flatMap((st) => st.rects.map((r) => `        <store-items top="${r.top}" left="${r.left}" bottom="${r.bottom}" right="${r.right}" town="${st.town}" />\n`)).join('')}    </game>
</scenario>
`;
}

/**
 * Where the start town opens onto the world: the exit in zone `zone` that
 * leads to it. Fort Emergence has one on each side, and a new game starts on
 * the caves side (`FORT_START_ZONE`).
 */
function findTownEntrance(zones: E3Outdoor[], town: number, zone: number): { sector: { x: number; y: number }; loc: { x: number; y: number } } {
  const z = zones[zone]!;
  const e = z.exitLocs.findIndex((l, k) => z.exitDests[k] === town && !isUnusedLoc(l));
  if (e < 0) throw new Error(`no outdoor entrance in zone ${zone} leads to town ${town}`);
  return { sector: { x: zone % E3_ZONES_WIDE, y: Math.floor(zone / E3_ZONES_WIDE) }, loc: z.exitLocs[e]! };
}

export interface EmitSummary { sectors: number; towns: number; sheets: number }

/** One of the game's files by name (`EXILE3.EXE`, `TER1.BMP`…). */
export type E3Read = (name: string) => Uint8Array;
/** Writes one file of the scenario tree, by its path in the tree. */
export type E3Write = (path: string, data: string | Uint8Array) => void;

/**
 * Converts Exile III, read file by file through `read`, into a scenario tree
 * written through `write`. Pure: no file system, so the same code runs in
 * Node (`emitNode.ts`) and in the player's browser (`src/platform/exile3.ts`).
 * `progress` hears roughly how far along it is, 0 to 1.
 */
export function convertE3(read: E3Read, write: E3Write, progress: (done: number) => void = () => {}): EmitSummary {
  const files = { exe: read('EXILE3.EXE'), outdoor: read('OUTDOOR.DAT'), town: read('TOWN.DAT') };
  const resources = readNeResources(files.exe);
  const strings = readStringTable(resources);
  const vehicles = readE3Vehicles(files.exe);
  const horseNumber = vehicleNumbers(vehicles.horses);
  const boatNumber = vehicleNumbers(vehicles.boats);
  // The scenario's own node builder, made below; `scenString` reaches it
  // from the town scripts.
  let scen: SpecBuilder | null = null;
  const e3Src: ScriptSource = {
    strings, dialogs: readDialogs(resources),
    scenString: (text) => {
      if (!scen) throw new Error('scenario strings are not ready');
      return scen.text(text);
    },
    horse: (k) => horseNumber[k] ?? -1,
    boat: (k) => boatNumber[k] ?? -1,
    stampedItem: (item, ability) => {
      const k = stampedIndex(item, ability);
      if (k < 0) throw new Error(`no stamped item ${item} with ability ${ability}: add it to notes.ts's SCRIPT_STAMPS`);
      return stampBase + k;
    },
    noteItem: (item, ability) => {
      const k = noteItems.findIndex(([i, a]) => i === item && a === ability);
      if (k < 0) throw new Error(`no note item ${item} with ability ${ability}: add it to notes.ts's SCRIPT_NOTES`);
      return noteBase + k;
    },
    scenNode: (build) => {
      if (!scen) throw new Error('scenario nodes are not ready');
      return build(scen);
    },
    exeString: (seg, off) => {
      const bytes = readNeSegment(files.exe, (seg - 0x1000) / 8 + 1);
      const end = bytes.indexOf(0, off);
      return new TextDecoder('latin1').decode(bytes.subarray(off, end < 0 ? undefined : end));
    },
  };
  const terrain = readE3Terrain(files.exe, strings);
  const zones = readE3Outdoors(files.outdoor);
  const towns = readE3Towns(files.town);
  const start = readE3Start(files.exe);

  // header.exs: the OBoE marker every unpacked tree carries.
  write('header.exs', new Uint8Array([0x4f, 0x42, 0x4f, 0x45, 0x01, 0x00, 0x00, 0x01, 0x02, 0x00, 0x00, 0x04]));
  write('terrain.xml', terrainXml(withTer255(terrain), readE3HiddenEntrances(files.exe)));
  const hiddenTowns = new Set(readE3HiddenTowns(files.exe));
  // Monsters: E3's table through the legacy importer, drawn from E3's own
  // sprites cut into the custom cells the terrain leaves (`freeMonsterCells`).
  const terrainSheets = buildTerrainSheets(read);
  const legacyMonsters = readE3Monsters(files.exe, strings);
  // The sprites E3's dialogs show (`5_4xx`, a raw sprite index, one cell)
  // get cells of their own after the monsters'.
  const dialogSprites = [...new Set([...e3Src.dialogs.values()].flatMap((d) => d.controls)
    .map((c) => /^5_(4\d\d)$/.exec(c.text)).filter((m) => m !== null).map((m) => Number(m[1]) - 400))];
  const monsterArt = buildMonsterSheets(read, [
    ...legacyMonsters.map((m) => ({ pic: m.pictureNum, w: m.xWidth, h: m.yWidth })),
    ...dialogSprites.map((pic) => ({ pic, w: 1, h: 1 })),
  ], terrainSheets);
  const spritePic = new Map(dialogSprites.map((x, i) => [x, monsterArt.pics[legacyMonsters.length + i]!]));
  // The maps and carvings go after the items' sheet.
  const mapBase = terrainSheets.length + monsterArt.sheets.length + 1;
  e3Src.dialogPic = (tag) => e3DialogPic(tag, spritePic, mapBase);
  const monsters = legacyMonsters.map((m, n) => {
    // E3's special skill 30 is a mild disease touch: the arm for 25 at
    // strength 2 (`1018:6516`, the same as 1997's COMBAT.CPP:2343), and E3's
    // own list of the skills calls it "Causes mild disease". OBoE's legacy
    // import makes 30 a petrifying touch, after 1997's editor's name for it
    // (string 6031), which no code of either original carries out — so the
    // cockroaches (143, 144) turned PCs to stone.
    //
    // 22–24 and 35 are E3's radiating skills (`monst_radiate`, 1018:5a9c;
    // `e3Radiate.ts`), where 1997 kept a separate `radiate` field and used
    // the numbers for Martyr's Shield, a paralysis ray, a dumbfounding touch
    // and a killing touch — which OBoE's import gave E3's Salamander, Ice
    // Drake and Alien Slime. 22–24 become RADIATE in E3's shape; 35, the
    // Alien Slime's, is done by monster number and needs nothing here.
    const skill = m.specSkill === 30 ? 25 : (E3_RADIATE[m.specSkill] || m.specSkill === 35) ? 0 : m.specSkill;
    const mon = convertMonster({ ...m, specSkill: skill });
    if (m.specSkill === 30) mon.abil[MonstAbil.STATUS]!.gen.strength = 2;
    const radiate = E3_RADIATE[m.specSkill];
    if (radiate) {
      const a = mon.abil[MonstAbil.RADIATE]!;
      a.active = true;
      a.radiate = { type: radiate[0], pat: radiate[1], chance: 100 };
    }
    // E3's gaze (1018:70c4) is 1997's: d20 + level / 4 + bless against 14,
    // nothing taken off for the gazer. OBoE's takes 25% of its level.
    const petrify = mon.abil[MonstAbil.PETRIFY]!;
    if (petrify.active) petrify.gen.strength = 0;
    // E3's attack word is 1997's, `(dice − 1) × 100 + sides`: its
    // `monster_attack` swings whenever it is positive and rolls
    // `a / 100 + 1` dice (`1018` around `:10241` of the decompile), as
    // 1997's COMBAT.CPP:2295 and INFODLGS.CPP:489 do. OBoE's legacy import
    // takes `a / 100`, a die short, and none at all under 100 — so E3's
    // slimes (7, 8) never attacked.
    mon.attacks = mon.attacks.map((att, i) => {
      const a = m.a[i] ?? 0;
      return a > 0 ? { ...att, dice: Math.trunc(a / 100) + 1, sides: a % 100 } : att;
    });
    mon.pictureNum = monsterArt.pics[n]!;
    // E3's `make_town_hostile` gives BoE's guard boost (health ×3, two
    // statuses 8) to monsters 91 and 92 alone (1070:24e6).
    mon.guard = E3_BOOSTED_GUARDS.includes(n);
    const breath = mon.abil[MonstAbil.DAMAGE2];
    if (breath?.gen.type === MonstGen.BREATH) breath.gen.range = E3_BREATH_RANGE;
    return mon;
  });
  // Items: E3's table through the legacy importer, pictured from one custom
  // sheet after the monsters'.
  const itemSheetNum = terrainSheets.length + monsterArt.sheets.length;
  // E3's food isn't in its item table: the food shops sell from a list of
  // their own (shops.ts), which goes on the end.
  const shopTables = readE3ShopTables(files.exe);
  const e3Items = readE3Items(files.exe);
  const foodBase = e3Items.length;
  // After the food, the notes E3's scripts make by stamping a readable
  // ability onto a table item.
  const noteBase = foodBase + shopTables.food.length;
  const isGoldOrFood = (item: number) => e3Items[item]?.variety === 3 || e3Items[item]?.variety === 11;
  const noteItems = e3NoteItems(towns, isGoldOrFood);
  // After the notes, the items given some other ability of their own.
  const tableAbilities = readE3ItemAbilities(files.exe);
  const stampBase = noteBase + noteItems.length;
  const stampedItems = e3StampedItems(towns, isGoldOrFood, (item) => tableAbilities[item] ?? 0);
  const stampedIndex = (item: number, ability: number) =>
    stampedItems.findIndex(([i, a]) => i === item && a === ability);
  const personalityFaces = readE3PersonalityFaces(files.exe);
  let mutePersonalities = new Map<number, number>();
  const townTables: TownTables = {
    type: (p) => {
      if (isGoldOrFood(p.itemCode) || p.ability < 0) return p.itemCode;
      if (isE3NoteAbility(p.ability)) return noteBase + noteItems.findIndex(([i, a]) => i === p.itemCode && a === p.ability);
      const k = stampedIndex(p.itemCode, p.ability);
      return k < 0 ? p.itemCode : stampBase + k;
    },
    charges: (p) => (isGoldOrFood(p.itemCode) ? p.ability : p.charges > 0 ? p.charges : -1),
    hidden: (t) => hiddenTowns.has(t),
    face: (p) => personalityFaces.get(p),
    mute: (p) => mutePersonalities.get(p),
  };
  const e3Abilities = [...tableAbilities, ...shopTables.food.map(() => 0), ...noteItems.map(([, a]) => a),
    ...stampedItems.map(([, a]) => a)];
  scen = new SpecBuilder(e3Src, (label) => Math.max(0, BASIC_BUTTONS.indexOf(label)));
  mutePersonalities = e3MutePersonalities(scen, e3Src.exeString!);
  // First sightings (towns/sightings.ts): each plague monster's onsight node.
  // A range of monsters shares one script, so one node.
  const sightNodes = new Map<unknown, number>();
  for (const [m, steps] of sightingScripts(scen)) {
    if (!sightNodes.has(steps)) sightNodes.set(steps, scen.compile(steps));
    const mon = monsters[m];
    if (mon) mon.seeSpec = sightNodes.get(steps)!;
  }
  write('monsters.xml', monstersXml(monsters));
  const noteNodes = new Map<number, number>();
  // A stamped item's ability goes through E3's code table, with the level as
  // strength, as for an item with no namesake in BoE (`readE3Items`).
  const stamped = stampedItems.map(([k, a]) => ({
    ...e3Items[k]!, ability: E3_ABILITY_TO_LEGACY[a] ?? 0, abilityStrength: e3Items[k]!.itemLevel,
  }));
  // Each item's E3 table record, for saves for the original (`Item.e3Item`);
  // the shops' food is not in the table.
  const tableRecords = [...e3Items.map((_, k) => k), ...shopTables.food.map(() => -1),
    ...noteItems.map(([k]) => k), ...stampedItems.map(([k]) => k)];
  const items = [...e3Items, ...shopTables.food, ...noteItems.map(([k]) => e3Items[k]!), ...stamped].map((old, k) => {
    const it = convertItem(old);
    it.graphicNum = 1000 + itemSheetNum * 100 + old.graphicNum;
    it.e3Item = tableRecords[k] ?? -1;
    // E3's scripts name kinds of item by their **ability** byte, +10 (unicorn
    // horns are 111): `FUN_1070_06f4` compares it, not `type_flag` at +11,
    // which only says what stacks (a horn's is 43). The engine's item-class
    // nodes read the special class. Pants (variety 22) are a class of the
    // converter's, which a spot in Rentar-Ihrno's keep looks for.
    if (old.variety === 22) it.specialClass = PANTS_CLASS;
    else it.specialClass = e3Abilities[k] ?? 0;
    // A readable item runs its case of E3's switch when used (`notes.ts`):
    // a scenario node, through OBoE's CALL_SPECIAL ability. E3's item chart
    // (1140:0000, read by `FUN_10c0_2c92`) has 10 for all of 0xa0–0xb7:
    // usable anywhere, and `inept_ok`, so a magically inept PC can read.
    const ability = e3Abilities[k] ?? 0;
    // E3's own code, for the rules where E3 and BoE part (`Item.e3Ability`).
    it.e3Ability = ability;
    // Where BoE's rule is E3's with another strength, E3's strength. A ring of
    // regeneration heals 0 to strength/3 in `increase_age`, and E3 0 to level
    // + 1 (`1010:5889`); a uranium bar diseases by its strength, and E3 by 2.
    if (ability === 46) it.abilStrength = 3 * (old.itemLevel + 1);
    if (ability === 110) it.abilStrength = 2;
    if (isE3NoteAbility(ability)) {
      if (!noteNodes.has(ability)) noteNodes.set(ability, scen!.compile(e3NoteSteps(scen!, ability)));
      it.ability = ItemAbil.CALL_SPECIAL;
      it.abilStrength = noteNodes.get(ability)!;
      it.ineptOk = true;
    }
    return it;
  });
  write('items.xml', itemsXml(items));

  // Conversations, and the shops they open.
  const speakers: E3Speaker[] = towns.flatMap((t) => townCreatures(t).flatMap((c, index) =>
    c.number > 0 && c.personality > 0
      ? [{ town: t.number, index, personality: c.personality, extra1: c.extra1, extra2: c.extra2 }] : []));
  const shops = standardShops();
  // The scenario's own specials: scripted replies, and the daily reset their
  // day stamps need.
  const talk = convertE3Talk(readE3Talk(strings), speakers, shopTables, E3_TOWN_COUNT, shops.length, foodBase, scen);
  const newDay = scen.dailyReset(DAILY_FLAGS, dailyPlot(scen));
  e3Src.shop = talk.shop;
  // Special items: a name and a description each, from string 1801, and
  // what Using three of them does (`specItems.ts`).
  const { items: specialItems, amuletNode } = e3SpecialItems(scen, (id) => strings.get(id) ?? '', E3_SPECIAL_ITEMS);

  // For the browser's test panel (`?debug=1`): E3's spot numbers, so a
  // spot can be matched with its line in `towns/`.
  type DebugSpots = SpotScript['spots'];
  // Flags written `0x…` in the panel are party-record offsets, as in the C.
  const debug = { zones: {} as Record<number, DebugSpots>, towns: {} as Record<number, DebugSpots>, flagOffset: 0x84 };
  zones.forEach((z, i) => {
    const base = `out/out${i % E3_ZONES_WIDE}~${Math.floor(i / E3_ZONES_WIDE)}`;
    const spots = z.specialLocs.map((loc, k) => ({ loc, id: z.specialId[k] ?? 0 }));
    // The converter's own spots on town entrances (`EntranceMark`).
    const marks = [...FORT_ENTRANCES, ...WOLF_PIT_ENTRANCES, ...ARMY_CAMP_TOWERS].filter((e) => e.zone === i);
    const own = ZONE_SCRIPTS.get(i);
    marks.forEach((m, k) => spots.push({ loc: m.loc, id: ENTRANCE_MARK_SPOT + k }));
    // The groups in `sectorXml`'s order: special encounters, then wandering.
    const groupScripts: GroupScript = (b) => [...z.specialEnc, ...z.wandering]
      .map((g) => ({ key: [g.words[0], ...g.words.slice(3)].join(), ...e3GroupSteps(b, g) }));
    const firstMonster = (g: number) => z.specialEnc[g]?.monst.find((m) => m > 0);
    const zoneSrc: ScriptSource = {
      ...e3Src,
      encounterPic: (g) => {
        const m = firstMonster(g);
        const pic = m === undefined ? undefined : monsterArt.pics[m];
        return pic === undefined ? undefined : [pic, 3];
      },
    };
    const script = e3SpotScript(spots, { zone: i }, zoneSrc, (x, y) => z.terrain[x]?.[y] ?? 0, !marks.length ? own
      : (b) => new Map([...own?.(b) ?? [], ...marks.map((m, k): [number, Step[]] => [ENTRANCE_MARK_SPOT + k, m.steps?.(b) ?? [b.setFlag(m.flag, m.value)]])]),
    undefined, undefined, groupScripts);
    write(`${base}.xml`, sectorXml(z, i, strings, script));
    write(`${base}.map`, sectorMap(z, i, strings, script));
    write(`${base}.spec`, script.spec);
    debug.zones[i] = script.spots;
    progress(0.1 + 0.3 * (i + 1) / zones.length);
  });
  const template = villageTemplate(towns);
  // Each village some of whose buildings can fall to ruin, and the hidden
  // record after E3's 200 that holds it in ruins (`village.ts`).
  const ruins = new Map<number, { record: number; buildings: RuinableBuilding[] }>();
  for (const t of towns) {
    if (!t.village) continue;
    const buildings = ruinableBuildings(t.village);
    if (buildings.some((bd) => bd.day >= 0) || (t.townChopTime > 0 && buildings.length > 0)) {
      ruins.set(t.number, { record: E3_TOWN_COUNT + ruins.size, buildings });
    }
  }
  const townCount = E3_TOWN_COUNT + ruins.size;
  const villageZone = new Map<number, number>();
  zones.forEach((z, i) => z.exitDests.forEach((d, e) => {
    if (!isUnusedLoc(z.exitLocs[e]!) && !villageZone.has(d)) villageZone.set(d, i);
  }));
  towns.forEach((t) => {
    const base = `towns/town${t.number}`;
    // A village is built from its record (village.ts), in the caves if its
    // entrance is: E3 decides by the party's zone column.
    const underground = villageZone.get(t.number) !== undefined && villageZone.get(t.number)! % E3_ZONES_WIDE >= 7;
    const terrain = townTer255(t.number, t.village ? buildE3Village(template, t.village, underground, t.number) : t.terrain);
    let spots = t.specialLocs.map((loc, k) => ({ loc, id: t.specId[k] ?? 255 }));
    // The Slime Pit's pools are spots of their own (`towns/slimePit.ts`), in
    // place of the spot 0 two of them had, which does nothing.
    // Replaced in place, and the rest added after, so no other spot's index
    // (which names its once-only flag, `e3SpotFlag`) moves.
    if (t.number === 23) {
      const pool = (l: { x: number; y: number }) => SLIME_POOLS.findIndex(([x, y]) => l.x === x && l.y === y);
      spots = spots.map((s) => (pool(s.loc) >= 0 ? { ...s, id: POOL_SPOT + pool(s.loc) } : s));
      spots.push(...SLIME_POOLS.flatMap(([x, y], i) => (spots.some((s) => s.id === POOL_SPOT + i) ? [] : [{ loc: { x, y }, id: POOL_SPOT + i }])));
    }
    // The Ritual of Sanctification's squares (`towns/sanctify.ts`), after the rest.
    spots.push(...sanctifySpots(t.number));
    const creatures = townCreatures(t);
    const entry = townEntryScript(t.number, new Set(creatures.map((c) => c.number)),
      creatures.filter((c) => c.number >= 138 && c.number <= 141).map((c) => c.startLoc), t.entryMsg, t.deadMsg);
    const ruin = ruins.get(t.number);
    const script = e3SpotScript(spots, { town: t.number }, { ...e3Src, creatures, terrain },
      (x, y) => terrain[x]?.[y] ?? 0, withSanctify(t.number, TOWN_SCRIPTS.get(t.number)),
      ruin ? (b, dead) => [...villageRuinSteps(b, t, ruin.record, ruin.buildings), ...entry?.(b, dead) ?? []] : entry,
      townKillScript(t.number, creatures), undefined, HOSTILE_SCRIPTS.get(t.number), TIMER_SCRIPTS.get(t.number),
      townTalkScript(creatures, e3Src.exeString!));
    write(`${base}.xml`, townXml(t, townName(strings, t.number), talk.personalityOf, strings, script, townTables));
    write(`${base}.map`, townMap(t, terrain, strings, script, vehicles));
    write(`${base}.spec`, script.spec);
    debug.towns[t.number] = script.spots;
    progress(0.4 + 0.5 * (t.number + 1) / towns.length);
    // Talk block b is talk<b>.xml, whichever town its people live in.
    const speech = talk.speeches[t.number];
    write(`towns/talk${t.number}.xml`, speech ? dialogueXml(speech, t.number) : `${XML_HEAD}<dialogue boes="2.0.0">\n</dialogue>\n`);
    if (ruin) {
      // The village in ruins: never entered, only copied from.
      const ruined = townTer255(t.number, buildE3Village(template, t.village!, underground, t.number, true));
      const rb = `towns/town${ruin.record}`;
      write(`${rb}.xml`, ruinTownXml(`${townName(strings, t.number)} (ruins)`));
      write(`${rb}.map`, mapFile(ruined, VILLAGE_SIZE, new Map()));
      write(`${rb}.spec`, '');
      write(`towns/talk${ruin.record}.xml`, `${XML_HEAD}<dialogue boes="2.0.0">\n</dialogue>\n`);
    }
  });
  // E3's dialogs that the engine shows as more than one (`e3DialogPageTexts`),
  // for a test that lines E3's dialogs up with the port's (`test/e3emu.test.ts`).
  // And every dialog's number of buttons, which E3 returns the control id of.
  const dialogPages: Record<number, number> = {}, dialogButtons: Record<number, number> = {};
  for (const [id, d] of e3Src.dialogs) {
    const n = e3DialogPageTexts(d).length;
    if (n > 1) dialogPages[id] = n;
    dialogButtons[id] = d.controls.filter((c) => /^[01]_\d+$/.test(c.text)).length;
  }
  write('debug.json', JSON.stringify({ ...debug, dialogPages, dialogButtons }));
  // What reading and writing E3's own saves needs from the EXE (src/fileio/e3SaveImport.ts).
  const saveDefaults = readE3SaveDefaults(files.exe, files.town, files.outdoor);
  write('e3save.json', e3SaveDefaultsToJson(saveDefaults));
  // E3's job boards (src/game/e3Jobs.ts): their text, as scenario strings.
  // Deliveries match the target's engine personality, E3's less one, so no
  // target may have been cloned for a shop.
  for (const p of E3_JOB_TARGET_PERSONALITY) {
    for (const s of speakers) {
      if (s.personality === p && talk.personalityOf.get(`${s.town}:${s.index}`) !== p - 1)
        throw new Error(`job target personality ${p} was cloned; e3Jobs.ts matches E3's number`);
    }
  }
  const jobBase = scen.strings.length;
  for (const str of e3JobStrings((id) => strings.get(id) ?? '', e3Src.exeString!)) scen.text(str);
  // The Skribbane Herb's messages (src/game/e3ItemUse.ts): block 0x37's
  // 0x14 (the first ten herbs), 0x15 (after) and 0x16 (withdrawal), each
  // `FUN_1008_37de(0x37, i, 57)`.
  const skribbane = [0x14, 0x15, 0x16].map((i) => scen.compile([scen.msg(0x37, i)]));
  // The Uranium bar's message (src/game/e3Uranium.ts): `FUN_1008_37de(0x34,
  // 0x27, 3)` at `1010:5e8b`.
  const uranium = scen.compile([scen.msg(0x34, 0x27, 0, undefined, 3)]);
  // The moving walls' crush (src/game/e3MovingWalls.ts): `FUN_1008_37de(0x3d,
  // 0x29, 55)` at `10c0:5c2a`, in towns 54 and 71 (`10c0:6aa2`).
  const crushed = scen.compile([scen.msg(0x3d, 0x29, 0, undefined, 0x37)]);
  // Gale's guards (src/game/e3Gale.ts): `FUN_1008_3812(0x37, 0x19, 0x37,
  // 0x1a, 57)` and the cell, `FUN_10c0_46a4(0x12, 0x2f, 1)`, at `10c0:6e92`.
  const escort = scen.compile([scen.msg(0x37, 0x19, 0x1a), scen.moveParty(0x12, 0x2f)]);
  // Last, since the places' scripts may add scenario strings and nodes.
  write('scenario.spec', scen.spec);
  // Last, since the places' scripts can add shops of their own.
  shops.push(...talk.shops);
  const cursors = readE3Cursors(resources);
  write('scenario.xml', scenarioXml(start, findTownEntrance(zones, start.town, FORT_START_ZONE), shops, specialItems, scen.strings, newDay, readE3RoadJoins(files.exe), jobBase, skribbane, e3JournalStrings((id) => strings.get(id) ?? ''), cursors, townCount, uranium, crushed, escort, readE3Crumbles(files.exe), amuletNode, readE3Unlocks(files.exe), readE3StartItems(files.exe), e3Src.exeString!(...E3_ADD_PC_REFUSAL),
    { mage: saveDefaults.mageSpells, priest: saveDefaults.priestSpells }));
  const sheets = [...terrainSheets, ...monsterArt.sheets, buildItemSheet(read), ...e3MapSheets(read)];
  sheets.forEach((s, i) => write(`graphics/sheet${i}.png`, encodePng(s)));
  // E3's own sounds, which a scenario's `sounds/SNDn.wav` puts in place of
  // the engine's (OBoE's `ResMgr::sounds.pushPath`). Resource k + 1 is sound
  // k: `play_sound(n)` loads resource n + 1. Twelve of the hundred are not
  // BoE's: 7, 13, 16 (entering a town), 21, 22, 23, 34, 57 (the message box),
  // 78, 79 (swapped), 90 and 99.
  for (const [id, wav] of readSounds(resources)) write(`sounds/SND${id - 1}.wav`, wav);
  for (const c of cursors) write(`cursors/${c.name}.png`, encodePng(c.image));
  // E3's dialog pictures and talking faces, in place of the game's own sheets
  // (OBoE's override sheets, fileio_scen.cpp:2431). Same grids as BoE's:
  // 36×36 four across, and 32×32 ten across. E3 has fewer of each; the
  // engine keeps BoE's beyond them (`installSheetOverrides`).
  for (const [name, bmp] of E3_SHEET_OVERRIDES) write(`graphics/${name}.png`, encodePng(decodeBmp(read(bmp))));
  write('graphics/pixpats.png', encodePng(buildE3Patterns(read)));
  for (const [name, bmp] of E3_PICTURES) write(`graphics/${name}.png`, encodePng(decodeBmp(read(bmp))));
  for (const [name, img] of e3Panels(read)) write(`graphics/${name}.png`, encodePng(img));
  write('graphics/textbar.png', encodePng(decodeBmp(read('TEXTBAR.BMP'))));
  // The frame round the terrain view: E3's wooden bevel, 279×351 as 1997's
  // `win_from_rects[0]` (GRAPHICS.CPP:101), where OBoE's is a stone rope.
  write('graphics/terscreen.png', encodePng(decodeBmp(read('TERSCRN.BMP'))));
  // E3's instant help, string block 10 (3000 + n), which its `give_help`
  // (`FUN_1008_38d6`) shows by 1997's numbers — the engine's too — in place
  // of BoE's wording. A number E3 has no string for keeps BoE's.
  write('strings/help.txt', Array.from({ length: 300 }, (_, k) => strings.get(3001 + k) ?? '').join('\n') + '\n');
  progress(1);
  return { sectors: zones.length, towns: towns.length, sheets: sheets.length };
}
