# Findings

## 1. Bug: saving loses creatures that are waiting to appear (PR #10)

Creatures a script brings in later weren't saved, so after a load they never
came. Seen at the Troglo Temple's altars. `bringIn` is used in 14 of the town
script files, so other ambushes were likely affected, in this recorded game too.

## 2. Checked: the Golddale Mines' fireballs

One step, one fireball (15d6 to each PC), up to twelve in all. The port matches
EXILE3.EXE on all 56 cases run for that town. The bug that threw all twelve at
once was already fixed on 2026-10-10 (`castSpellOnSpace`).

## 3. Tactics that turned the game

- **Paralyze** hits up to five targets at level 40 and lasts the fight. Hill
  giants (L10-14) nearly always fail to resist.
- **Major Blessing** hastes, blesses and poisons weapons for the whole party.
  Its crystal is in a part of Ghikra only a boat reaches; New Cotra sells one
  for 500 gold. The party needs 15 Mage Lore between them.
- Back mages off and cast with the last action point.

## 4. Difficulty: look at these, not proven wrong

- The Troglo Temple haakai (L35) won every fight I saw through, against a L9-18
  party without the tactics above. The recorded game passes it only because of bug 1.
- Monster health goes up at 130 total party levels (`difficultyAdjust`).
- The Caves of the Giants refill after a camp outside.

## 5. Played

- Slimes and roaches: ended, reported and rewarded.
- Troglodytes: both altars, Vothkaro, Elhioc, the scroll, the Dispel Barrier tome.
- Giants: upper caves, trophies, prisoners, Bruskrud's pay, and the lower
  caves' key and runes, which put the Concealed Tunnel on the map.

## 6. Not played

The Concealed Tunnel, the Barrier Cavern, the golems, Grah-Hoth (day 160), the
endgame and the optional dungeons.
