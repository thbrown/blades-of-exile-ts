import { readFileSync } from 'node:fs';
import { loadScenario } from '../src/fileio/loadScenario';
import { FsSource } from '../src/fileio/source';
import { buildOpcodeTable } from '../src/fileio/specialParse';
import type { Scenario } from '../src/data/scenario';
import { fileURLToPath } from 'node:url';
export async function loadExile3(): Promise<Scenario> {
  const root = (p: string) => fileURLToPath(new URL(`../public/${p}`, import.meta.url));
  const scen = await loadScenario(new FsSource(root('scenarios/exile3')), buildOpcodeTable(readFileSync(root('data/strings/specials-opcodes.txt'), 'utf8')));
  return scen;
}
