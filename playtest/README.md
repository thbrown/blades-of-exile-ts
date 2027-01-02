# Playing Exile III without a screen

A headless player for the Exile III port, built so that an LLM (or a script)
can play long stretches without running out of context.

## How it works

- **Goal-sized verbs** (`player.ts`): `toTown(8)`, `talk('Knight','miss')`,
  `sweep({rest: 0.8})`, `chores(...)`. Pathfinding, combat, looting, healing and
  training are code, so the player only spends words on decisions.
- **Short segments** (`segments/`): each one plays from one save to the next. A
  wipe or a stuck party reloads and tries the next seed.
- **Brief reports**: routine fights and steps are counted, not printed.
- **Tapes** (`tapes/`): every operation is recorded. `replay` plays the whole
  game again with no AI and compares each save, so it also works as a
  regression test for the engine.

It makes only moves a player can make: no teleports, no `killMonst`, no flag
writes. It does read whole maps, creature positions and some hidden item facts,
and it reloads after failures.

## Commands

    npm run e3        # once, to build the scenario
    npx vite-node playtest/run.ts play <segment>
    npx vite-node playtest/run.ts probe <file> --from <save>   # look, save nothing
    npx vite-node playtest/run.ts replay

A segment is a file exporting `{ from: '<save>', async run(g) { ... } }`.
`DIRECTORY.txt` lists who sells, trains and identifies what, and the word to ask.
`ledger.json` has the seed, attempts and result of each saved segment.

`video.ts` draws the recorded game as a film, a frame per step, blow and spell.

## Where the game stands

The main chain ends at `195-reward`: day 203, with every artifact quest done,
and Grah-Hoth, the giants' crystal and the golems' Mind Crystal destroyed. (`128-remote` to
`130-wait` are an early scouting trip, off the chain.) See `findings/FINDINGS.md`.

Stretches up to `63-supplies` were recorded before PR #10, and replay exactly
only on this branch's own base. The later ones replay on the merged engine:

    npx vite-node playtest/run.ts replay 195-reward --since 63-supplies
