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

**Finished.** `267-rentar` ends the game on day 252 with all six alive. See
`findings/FINDINGS.md` for what was played, what wasn't, and the bugs found.
(`128-remote` to `130-wait` are an early scouting trip, off the chain.)

The engine was fixed along the way, so each part replays exactly on the commit
that recorded it. Check it out, run `npm run e3`, copy in the latest
`ledger.json`, `saves/` and `tapes/`, and:

| segments | commit | command |
|---|---|---|
| to `63-supplies` | this branch's base | `run.ts replay 63-supplies` |
| to `195-reward` | `17afda9` | `run.ts replay 195-reward --since 63-supplies` |
| to `214-rest` | `9cfd6a2` | `run.ts replay 214-rest --since 195-reward` |
| to `258-rak6` | `b69801d` | `run.ts replay 258-rak6 --since 214-rest` |
| to the end | `d3ab7b7` | `run.ts replay 267-rentar --since 258-rak6` |
