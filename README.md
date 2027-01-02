## What is this?

An AI TypeScript port of the game player of [**Blades of Exile**](https://en.wikipedia.org/wiki/Blades_of_Exile), Jeff Vogel's 1997 fantasy role-playing game for Spiderweb Software, running in the browser. It keeps the original rules, the 605x430 screen and the original art. Besides the three scenarios the game shipped with, it also includes over 300 publicly available community-written scenarios, and you can add others from their `.zip`, `.exs` or `.boes` files.

This port also includes "Exile III: Ruined World" as a custom scenario. Stitched together from the 16-bit windows binary, the "Blades of Exile" original source code, and Open Blades of Exile. Plus a lot of guidance from me comparing it with the original game running in [OTVDM](https://github.com/otya128/winevdm). There are many bugs, It's still a work in progress.

This port also ships with a customizable mobile-device overlay under togglable "View" menu.

<img width="1466" height="690" alt="image" src="https://github.com/user-attachments/assets/69caf09c-8e53-4112-acc4-84ff43ffe9a3" />

## Try it
https://thbrown.github.io/blades-of-exile-ts/

It installs as an app (your browser's "Install" or "Add to Home Screen") and plays offline once it has loaded. A scenario works offline once you've played it online, and library scenarios once you've installed them.

Also some utility pages to help me dev:
[Map](https://thbrown.github.io/blades-of-exile-ts/exile3/map#valorim@168.0,240.0,0.061)
[Items](https://thbrown.github.io/blades-of-exile-ts/exile3/items)

## A Letter from a Human

Dear Fellow Human,

I regret to inform you that, other than the top portion of this README, nearly this whole project was written by AI. And a particularly jargony verbose AI at that. So probably don't waste your time reading it. However, this repo does, in fact, contain a working typescript port of Spiderweb Software's "Blades of Exile".

I started this project because I really love Exile III. If you're reading this, you probably already know that the [original version of this game](https://www.spiderwebsoftware.com/exile3/winexile3.html) is now free to play but wont run on modern windows or mac operating systems. I have been looking for a decade+ for ways to get it to run easily on my PC and, ambitiously, on my phone. I've used [VirtualBox](https://www.virtualbox.org), [OTVDM](https://github.com/otya128/winevdm), and a very clunky [DOSBOX](https://archive.org/details/exile3_ruined_world) in the browser over the years to make this happen. These methods are.... meh. Though I'm still grateful that they exist. What I really want is to just click a button and *POOF* there is Exile III like it was in the olden days. 

Of course there has been Blades of Exile, which [was open sourced a whole ago](https://www.spiderwebsoftware.com/blades/opensource.html) (now it lives at https://codeberg.org/OpenBoE/oboe). I was pleased to find an [itch.io](https://nqn.itch.io/blades-of-exile) version, but I encountered a few bugs after playing through it for a bit and I really just want to play Exile III again. 

So, when AI actually got good for coding (super early 2026) I decided I was going to try to get all of the open Blades of Exile repo to compile to web assembly (WASM), which, if you don't know, is a way to get programs written in languages like C++ to run in the browser. The plan was to then see if there was a way I could scenario-ify Exile III given the assets and old 16-bit binary. The WASM bit worked better than I thought it would, but that's not to say it worked well. [Repo](https://github.com/thbrown/exile-wasm) [Play](https://thbrown.github.io/exile-wasm/). Also, it seems, [I wasn't the only one with this idea](https://spiderwebforums.ipbhost.com/topic/34030-oboe-playable-in-the-browser-via-enscriptenwasm/) [Repo](https://github.com/mtstanfield/blades-of-exile-web) [Play](https://mtstanfield.github.io/blades-of-exile-web/). 

I had the same problem with the corners!

<img width="520" height="456" alt="image" src="https://github.com/user-attachments/assets/018d539e-f927-401b-9023-149626bd102a" />

Both of these implementations are way too buggy to really enjoy.

On top off all that, I know precious little about C++ build systems so was mostly flying blind. So, I decided not to pursue the Exile III scenarioification. On the other hand, I do know a fair bit about FE web dev...

Then it occurred to me. WASM is such a 2024 way of getting old programs running in a web browser. These days we just dispatch 100 sub-agents to port C++ to javascript and *POOF* there is Exile III like it was in the olden days.

In one very important particular way, this type of project is an ideal case for AI use because it hardly requires a lick of aesthetic creativity. Game originally worked like this: attempt to port it... after port, does it look the same? No? fix it. Yes? Port the next thing.

So, I figured I would attempt a straight up javascript/typescript port using AI w/ the WASM build as a reference implementation for comparison. 

With the exception of the main menu (and the mobile overlay), I tried to keep everything identical to how it was in the old game (trying to make smart tradeoffs between OBOE and the original opensourced code).

Now, I have only played a very small part of a few scenarios. So are probably many bugs that I have yet to encounter. But I hope to squash them, slowly over time, progressively as my Claude 5-hour limit continues to reset.

Right now, I'm trying to get Exile III into a BOE scenario. You can see it in the list of scenarios! You can even start playing it! But it doesn't work very well yet. Is it possible to get the whole thing working? Idk, but it's looking increasingly probable and if there was ever a time that this feat was do-able since this game originally came out, it's now. So standby.

I might attempt to port the editor at some point and host some nice cloud bucket for actively sharing/rating new scenarios, but no promises here. It's less likely I will scenario-ify Exile I and Exile II, just because I never played them when I was younger so the nostalgia batteries that are powering this Exile III porting adventure won't work there.

Sincerely,

Thomas

---

## Has this actually been tested?

Yes. **Exile III has been played from a new party to the ending**, and you can
watch it. An AI (Claude) played it, not a person, so here is exactly what that
means.

- **It played by the rules.** It walked, fought, talked, shopped and cast like
  any party, through the same engine the browser runs. No teleporting, no
  edited characters, no flags set by hand.
- **It save-scummed, a lot.** The game is 284 short stretches, each from one
  save to the next. When someone died, it reloaded and tried again. About two
  thirds of the stretches worked on the first go of the plan that got through;
  the worst took hundreds of tries. It could also see whole maps and a few
  hidden facts, which you can't.
- **It can be checked.** Every move is recorded. Playing the recording back
  gives the same saves, stretch by stretch, all the way to the end (each part on
  the version of the code it was played on, since bugs were fixed along the way).
- **It found five real bugs**, one of which made the game impossible to finish:
  [#10](https://github.com/thbrown/blades-of-exile-ts/pull/10),
  [#11](https://github.com/thbrown/blades-of-exile-ts/pull/11),
  [#12](https://github.com/thbrown/blades-of-exile-ts/pull/12),
  [#13](https://github.com/thbrown/blades-of-exile-ts/pull/13) and
  [#14](https://github.com/thbrown/blades-of-exile-ts/pull/14).

### Watch it, quest by quest

One frame per step, blow and spell. Dialog boxes aren't drawn. The links
download an `.mp4`.

| Quest | Video | Notes |
|---|---|---|
| First jobs: the goblin lair, the bandits, the unicorn horn | [watch](https://github.com/thbrown/blades-of-exile-ts/releases/download/exile3-playthrough/exile3-first-jobs.mp4) |  |
| The slime plague: the Slime Pit | [watch](https://github.com/thbrown/blades-of-exile-ts/releases/download/exile3-playthrough/exile3-slimes.mp4) |  |
| The roach plague: the Filth Factory | [watch](https://github.com/thbrown/blades-of-exile-ts/releases/download/exile3-playthrough/exile3-roaches.mp4) |  |
| The troglodytes: both altars, and under the castle | [watch](https://github.com/thbrown/blades-of-exile-ts/releases/download/exile3-playthrough/exile3-troglodytes.mp4) | Played before a bug fix, so the temple was missing its worst defenders ([#10](https://github.com/thbrown/blades-of-exile-ts/pull/10)). |
| The giants: the caves, and the lower caves' runes | [watch](https://github.com/thbrown/blades-of-exile-ts/releases/download/exile3-playthrough/exile3-giants.mp4) |  |
| Ring of Endless Magery: the Tower of Zkal | [watch](https://github.com/thbrown/blades-of-exile-ts/releases/download/exile3-playthrough/exile3-ring-of-endless-magery.mp4) |  |
| Fury Crossbow: the Pit of the Wyrm | [watch](https://github.com/thbrown/blades-of-exile-ts/releases/download/exile3-playthrough/exile3-fury-crossbow.mp4) |  |
| Knowledge Brew: the Monastery | [watch](https://github.com/thbrown/blades-of-exile-ts/releases/download/exile3-playthrough/exile3-knowledge-brew.mp4) | The recipe was fetched; the potion wasn't brewed. |
| Grah-Hoth: the overrun Tower of Magi | [watch](https://github.com/thbrown/blades-of-exile-ts/releases/download/exile3-playthrough/exile3-tower-of-magi.mp4) | Found [#11](https://github.com/thbrown/blades-of-exile-ts/pull/11). |
| Pachtar's Plate: the Lair of Drakos | [watch](https://github.com/thbrown/blades-of-exile-ts/releases/download/exile3-playthrough/exile3-pachtars-plate.mp4) |  |
| The Concealed Tunnel and the Barrier Cavern | [watch](https://github.com/thbrown/blades-of-exile-ts/releases/download/exile3-playthrough/exile3-barrier-cavern.mp4) | About 300 tries to get out alive. |
| The Orb of Thralni | [watch](https://github.com/thbrown/blades-of-exile-ts/releases/download/exile3-playthrough/exile3-orb-of-thralni.mp4) |  |
| The Black Halberd | [watch](https://github.com/thbrown/blades-of-exile-ts/releases/download/exile3-playthrough/exile3-black-halberd.mp4) |  |
| The golem plague: four spires, the Tower of Shifting Floors | [watch](https://github.com/thbrown/blades-of-exile-ts/releases/download/exile3-playthrough/exile3-golems.mp4) | About 500 tries at the Mind Crystal. |
| The New Formello murders, Erika, the Thought Crystal | [watch](https://github.com/thbrown/blades-of-exile-ts/releases/download/exile3-playthrough/exile3-new-formello.mp4) | Found [#12](https://github.com/thbrown/blades-of-exile-ts/pull/12). |
| The Empress's treaty | [watch](https://github.com/thbrown/blades-of-exile-ts/releases/download/exile3-playthrough/exile3-empress-treaty.mp4) |  |
| The Keep of Tinraya, and the river under it | [watch](https://github.com/thbrown/blades-of-exile-ts/releases/download/exile3-playthrough/exile3-tinraya.mp4) | Found [#13](https://github.com/thbrown/blades-of-exile-ts/pull/13). |
| The New Factory | [watch](https://github.com/thbrown/blades-of-exile-ts/releases/download/exile3-playthrough/exile3-new-factory.mp4) |  |
| The Great Walls | [watch](https://github.com/thbrown/blades-of-exile-ts/releases/download/exile3-playthrough/exile3-great-walls.mp4) |  |
| **Rentar-Ihrno, and the ending** | [watch](https://github.com/thbrown/blades-of-exile-ts/releases/download/exile3-playthrough/exile3-rentar-ihrno.mp4) | Found [#14](https://github.com/thbrown/blades-of-exile-ts/pull/14). |

How it was done, with the recordings: [`playtest/`](https://github.com/thbrown/blades-of-exile-ts/blob/playtest-harness/playtest/README.md). What it
found, blow by blow: [`FINDINGS.md`](https://github.com/thbrown/blades-of-exile-ts/blob/playtest-harness/playtest/findings/FINDINGS.md).

### What hasn't been tested

- **The screen.** The play-through drove the rules, not the browser: buttons,
  dialogs, sound and the **touch controls** still need people.
- **Side content in Exile III**: most job-board errands, many side towns, a few
  spells, and the Troglo Temple at full strength.
- **Whether it all matches the original.** Finishing the game shows it works,
  not that every number is the same. The open questions are in
  [`E3-CHECK-IN-ORIGINAL.md`](E3-CHECK-IN-ORIGINAL.md).
- **The community scenarios**, and the three that shipped with Blades of Exile,
  haven't been played start to finish.

### Found something?

[Open an issue](https://github.com/thbrown/blades-of-exile-ts/issues) saying
what happened, what you expected, and where you were. A saved game that shows
it helps most. If it differs from the original Exile III, use **File → Export
as Exile III Save…** to write an `exile3.sav` that both games can load.

## Running it

```
npm install
npm run dev          # http://localhost:5199
npx vitest run       # the tests, headless
```

## Where it comes from

- **Blades of Exile** by Spiderweb Software. The 1997 source release is the
  specification this port follows.
- **Open Blades of Exile**, the community's continuation of that source,
  through a WebAssembly build of it, which is the running reference.
- **The community scenarios** in the library come from
  [Spiderweb's scenario archive](https://www.spiderwebsoftware.com/blades/scen_list.html).
  Scenarios missing from it come from
  [Kelandon's archive](https://spiderwebstuff.s3.us-west-1.amazonaws.com/archive/archive.html)
  and [TrueSite for Blades](https://truesite4blades.nethergate.net/), and
  forum scores come from the Spiderweb forums'
  [review board](https://spiderwebforums.ipbhost.com/forum/26-blades-of-exile-scenario-reviews/).
  Each belongs to its author, and each card in the game links to its listing.
  The files are trimmed to the scenario, its graphics and the author's
  documents.

## AI player

For testing and for fun the build provides an interface for AI to play. This is how I run it:

```
  cd ai-player
  npm install
  claude --model haiku
```

Then ask something like `Start a game of 'Exile III: Runined World' and play throught the slimes mission` A Chromium window opens on the game so you can watch it play. The dev server starts itself if it isn't already running.

## Licence

blades-of-exile-ts is released under the **GNU General Public License, version 2**
(`LICENSE`), the licence Spiderweb Software released the Blades of Exile source
under. The 1997 release's own `Blades of Exile License.txt` says so, as does
Open Blades of Exile. It is version 2 only: the release names no "or any later
version".

The GPL covers the code, and the Blades of Exile data this repository ships
(graphics, sounds, fonts, dialogs and the bundled scenarios) is taken from Open
Blades of Exile's GPL tree. The GPL does not cover:

- **Community scenarios.** Each belongs to its author. They are included in
  this repository under fair use (see below), not under the GPL.
- **Exile III: Ruined World.** It is Spiderweb's copyright, and it is not
  GPL. Its own licence (`GAMEINFO.TXT`) allows anyone to redistribute it free
  of charge, **unaltered**. So the repository carries Spiderweb's original
  freeware installer, byte for byte, in `vendor/exile3/` (whose README gives
  its source, checksum and terms). The site serves that installer as it is,
  and your browser converts it with the GPL converter (`tools/e3convert/`)
  the first time you play, keeping the result locally. A converted copy is
  never committed or published.

### Community scenarios: fair use, and removal on request

The community scenarios in the library (`docs/library/`) are included in this
repository and on the site under the fair use doctrine. Copyright in each one
stays with its author. I include them because:

- **The purpose is preservation, and it is non-commercial.** The scenarios are
  free to play here, as they always were. Nothing is sold, and there are no
  ads.
- **They were made to be shared freely.** Their authors released them free of
  charge through public archives. Keeping them playable takes nothing from
  anyone and keeps their work in front of new players.
- **They are unaltered.** Each download is the author's own file as
  published. It is only trimmed to the scenario, its graphics and the
  author's documents, and it is credited with a link to its listing.

The [cboe-scenarios](https://github.com/NQNStudios/cboe-scenarios) archive
takes the same approach.

**If you wrote one of these scenarios and want it removed,** open an issue on
this repository saying which scenario. I will take it out of the library and
purge it from the repository's git history, not just from the current
version. Copies other people have already made (forks, clones, caches) are
out of our hands.

**I have no reliable way to confirm who you are.** Many scenarios were
published under handles, most of the email addresses in them stopped working
long ago, and anyone can open an issue under any name. So I will ask for
something that ties you to the scenario. For example:

- a message from the address given in the scenario's own documents or
  archive listing;
- a post from the Spiderweb forum account the scenario was released or
  discussed under;
- or anything else that reasonably shows you are the author.

I'll attempt to decide in good faith, and may decline a request I can't 
connect to the scenario's author. That applies especially to a single request 
covering many scenarios by different authors.