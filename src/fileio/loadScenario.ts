/**
 * Scenario assembly — the load_scenario_v2 flow (fileio_scen.cpp:2340+)
 * for unpacked v2 scenario trees: scenario.xml, terrain.xml,
 * scenario.spec, then out/out{x}~{y}.{xml,map,spec} sector by sector.
 * (items.xml/monsters.xml/towns arrive with later milestones.)
 */

import { Scenario } from '../data/scenario';
import { captureScenarioState } from '../data/scenarioState';
import { SpecType } from '../data/special';
import { readItemsFromXml } from './itemsXml';
import { loadMap } from './mapParse';
import { readMonstersFromXml } from './monstersXml';
import { loadOutMapData, readOutdoorsFromXml } from './outdoorsXml';
import { buildOpcodeTable, parseSpecials } from './specialParse';
import { emptyScenario, readScenarioFromXml } from './scenarioXml';
import { ScenarioSource } from './source';
import { readTerrainFromXml } from './terrainXml';
import { loadTownMapData, readDialogueFromXml, readTownFromXml } from './townXml';
import { setUpLights } from '../game/lighting';
import { parseXmlDoc } from './xml';

export async function loadScenario(
  src: ScenarioSource,
  opcodes: Map<string, SpecType>,
  // Fired once the header is parsed and the remaining file count is known,
  // so a caller can size a progress bar before the town/sector fetches start.
  onExtraFilesKnown?: (count: number) => void,
): Promise<Scenario> {
  const hdr = readScenarioFromXml(
    await parseXmlDoc(await src.getText('scenario.xml'), 'scenario.xml'),
  );
  const scen = emptyScenario(hdr);
  scen.id = src.id;
  onExtraFilesKnown?.(4 + scen.numTowns * 4 + scen.outWidth * scen.outHeight * 3);

  scen.terTypes = readTerrainFromXml(
    await parseXmlDoc(await src.getText('terrain.xml'), 'terrain.xml'),
  );
  scen.scenItems = readItemsFromXml(
    await parseXmlDoc(await src.getText('items.xml'), 'items.xml'),
  );
  scen.scenMonsters = readMonstersFromXml(
    await parseXmlDoc(await src.getText('monsters.xml'), 'monsters.xml'),
  );
  // Exile III's casters have 8 spell points a level, and its last fourteen
  // monsters (177 on) 16 (`1090:013d`); BoE's all have 12.
  if (scen.featureFlags['monster-sp'] === 'exile3') {
    scen.scenMonsters.forEach((mon, n) => { mon.spPerLevel = n >= 0xb1 ? 16 : 8; });
  }
  // fileio_scen.cpp:1395 — shops name items by index, so they can only be
  // filled in once the item list exists.
  for (const shop of scen.shops) shop.refreshItems(scen.scenItems);
  scen.scenSpecials = parseSpecials(await src.getText('scenario.spec'), opcodes, 'scenario.spec');

  // Each town/sector's own files are fetched up front (promises started
  // immediately, not awaited yet) so the network runs them concurrently;
  // they're still awaited and parsed in original order below, so
  // scen.boats/horses and the push order stay exactly as sequential as
  // before — only the I/O overlaps, not the parsing.
  const townFetches = Array.from({ length: scen.numTowns }, (_, t) => {
    const base = `towns/town${t}`;
    return {
      xml: src.getText(`${base}.xml`),
      map: src.getText(`${base}.map`),
      spec: src.getText(`${base}.spec`),
      talk: src.getText(`towns/talk${t}.xml`),
    };
  });
  for (let t = 0; t < scen.numTowns; t++) {
    const base = `towns/town${t}`;
    const f = townFetches[t]!;
    const town = readTownFromXml(await parseXmlDoc(await f.xml, `${base}.xml`), `${base}.xml`);
    loadTownMapData(
      loadMap(await f.map, true, `${base}.map`),
      town, t, scen.boats, scen.horses, base,
    );
    town.specials = parseSpecials(await f.spec, opcodes, `${base}.spec`);
    // "Don't forget to set up lighting!" (fileio_scen.cpp:2261) — **here and
    // nowhere else**, save for `alter_space`. The map is built from the
    // scenario's terrain, before a single door has been opened.
    setUpLights((n) => scen.terTypes[n]!, town);
    scen.towns.push(town);
    scen.townTalk.push(readDialogueFromXml(await parseXmlDoc(await f.talk, `talk${t}.xml`), t, `talk${t}.xml`));
  }

  const sectorFetches = Array.from({ length: scen.outWidth }, (_, x) => Array.from({ length: scen.outHeight }, (_, y) => {
    const base = `out/out${x}~${y}`;
    return { xml: src.getText(`${base}.xml`), map: src.getText(`${base}.map`), spec: src.getText(`${base}.spec`) };
  }));
  for (let x = 0; x < scen.outWidth; x++) {
    scen.outdoors.push([]);
    for (let y = 0; y < scen.outHeight; y++) {
      const base = `out/out${x}~${y}`;
      const f = sectorFetches[x]![y]!;
      const sector = readOutdoorsFromXml(await parseXmlDoc(await f.xml, `${base}.xml`), `${base}.xml`);
      loadOutMapData(
        loadMap(await f.map, false, `${base}.map`),
        sector, { x, y }, scen.boats, scen.horses, base,
      );
      sector.specials = parseSpecials(await f.spec, opcodes, `${base}.spec`);
      scen.outdoors[x]!.push(sector);
    }
  }
  // The pristine copy of everything a game will write on. `applySave` puts it
  // back, which is this port's stand-in for the C++ reloading the scenario from
  // disk on every load (fileio_party.cpp:448).
  scen.pristine = captureScenarioState(scen);
  return scen;
}

/** Load the opcode table from the strings resource. */
export async function loadOpcodes(fetchText: (url: string) => Promise<string>) {
  return buildOpcodeTable(await fetchText('/data/strings/specials-opcodes.txt'));
}
