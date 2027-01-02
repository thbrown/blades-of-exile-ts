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

- Horses halve a journey: the whole of Valorim, north to south, takes a day. An
  inn costs 5 gold and restores everyone; a camp costs a day.
- Creatures start above their lasting health and settle to about half of that
  while the party waits in the same town.
- **Freeze, then kill.** Frozen creatures stay frozen for 1,000 turns. That took
  four Efreets (450 health) and two Drake Lords (1,500) without a scratch.
- Nobody can aim magic at a target that stands in an antimagic field.
- Keep the casters' strength for crowds (`thrift`): the way out of the
  Monastery went from over 200 failed tries to a success on the third.

## 5. Worth a look, not proven wrong

- Rakshasas (armour 20) take almost nothing from unblessed skill-20 fighters.
  Two stacked Major Blessings (+8 to each hit) and Wound kill one in a few rounds.

## 5b. Bug: X's people never come to Fort Emergence (PR #11)

Cutting Linda's gate never set event 4, which brings X and Solberg to the fort.
So a party could not learn mage spells 0x32 and 0x34. The fix and its test are
in PR #11. This play-through stays on the old scenario, and misses that lesson.

## 6. Played

- Slimes and roaches: ended, reported and rewarded.
- Troglodytes: both altars, Vothkaro, Elhioc, the scroll, the Dispel Barrier tome.
- Giants: upper caves, trophies, prisoners, Bruskrud's pay, and the lower
  caves' key and runes, which put the Concealed Tunnel on the map.
- **Grah-Hoth** (day 160): the overrun Tower, the Blessed Athame, the gate cut, the reward.
- **Ring of Endless Magery**: both floors of the Tower of Zkal, the closing
  walls, Zkal. All 40 charges are used.
- **Fury Crossbow**: the Pit of the Wyrm, the charged floor, and out.
- **Knowledge Brew**: the isles, the Monastery, the recipe, and the monks'
  ambush after it. Not brewed: that needs Alchemy 19.
- **Pachtar's Plate**: both levels of the Lair of Drakos, and out.
- **Concealed Tunnel and Barrier Cavern** (days 166-180): the barrels, the
  moving walls, the crystal smashed. The run out took about 290 tries: the
  Doomguards split when they are wounded, so the party must not fight them.
- **Orb of Thralni**: the cult's island, by boat to its east shore.
- **Black Halberd** (day 189): the two hall Rakshasas under stacked blessings,
  then the vault's ambush fought from inside its one-wide door.

Each stretch was retried from its save until it came off with nobody dead.
Most took under five tries.

## 7. Not finished

- The golems, the New Formello murders and the endgame.
