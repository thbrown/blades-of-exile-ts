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
- Resist Magic halves fire and cold breath, but lasts about eight turns, and a
  long wait burns it all off.
- **Lure, don't charge.** In the golems' hall, step up until seen, run back to
  the door and round the corner: 13 of 16 golems died there in one visit.
- **Freeze, then kill.** Frozen creatures stay frozen for 1,000 turns. That took
  four Efreets (450 health) and two Drake Lords (1,500) without a scratch.
- Nobody can aim magic at a target that stands in an antimagic field.
- Keep the casters' strength for crowds (`thrift`): the way out of the
  Monastery went from over 200 failed tries to a success on the third.

## 5. Worth a look, not proven wrong

- Rakshasas (armour 20) take almost nothing from unblessed skill-20 fighters.
  Two stacked Major Blessings (+8 to each hit) and Wound kill one in a few rounds.

## 5c. Bug: monsters had three times their health, until a load (PR #12)

Against a strong party (210+ levels), a town's monsters arrived with three
times their health, and saving and loading bled it away. An earlier version of
this section called the *load* the quirk. It was the other way round: Exile III
never scales a monster's health, and the converter's use of Blades of Exile's
difficulty rule tripled it. PR #12 turns that off and keeps the maximum over a
load. Segments up to `195-reward` were recorded before the fix.

## 5d. Bug: a boat couldn't go under a bridge (PR #13)

The river under the Keep of Tinraya runs beneath two bridges, and the boat
stopped at the first. **Without this the game can't be finished.**

## 5e. Bug: save in a town, load, leave, and the dead came back (PR #14)

Loading lost the town's label, so leaving filed it under no town at all. See
DIVERGENCES #68. This is why earlier "reinforcements" kept appearing in the
Great Walls and the Keep of Rentar-Ihrno, which those raids had to fight twice.

## 5f. Tactic: caging a caster in antimagic

A monster with magic may never step into an antimagic field
(`monst_check_one_special_terrain`), and can't cast from inside one. So a cloud
on top of a Rakshasa or a Vahnatai mage holds it still and silent, and shuts its
friends out. With the Stealth spell (3% a turn to be noticed, instead of 49%),
that turned fights that had failed over 200 times into a first-try success. I
haven't checked whether the original plays this way; the rule is the same
code in BoE.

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
Most took one or two; the Barrier Cavern took hundreds.
- **The golems** (days 190-203): Dalakros fed, Zalifar, four spires, all three
  floors of the tower, the Mind Crystal, and the reward. The Crystal took
  about 500 tries over several plans; its last batch succeeded on the 82nd.

- **New Formello** (days 203-205): the murders solved, the Murder Cave's key, Erika's amulets.
- **Thought Crystal**, and the **Empress's treaty** (Blackcrag, Prazac, the
  courier, Footracer opened): days 205-214.
- **Keep of Tinraya** and the river under it, capture and escape, the Crystal
  Souls silenced: days 214-221.
- **New Factory**: days 221-225. **Great Walls**: days 225-234.
- **Rentar-Ihrno**: Bon-Ihrno's refuge, the four stairs, the ten levers, Erika's
  duel, and the pedestal. **Won on day 252 with all six alive.**

284 stretches from a new party to the ending; 185 came off on the first seed of
their final plan. The long ones: the run out of the Barrier Cavern (~300), the
Mind Crystal (~500), the Great Walls' runes (36 on the last plan), and the Keep's
Rakshasas (several hundred over many plans before the antimagic cage).

## 7. Not played

- The library on the Tower of Shifting Floors' second floor (Divine Thud, Mindduel).
- X's spell lesson at Fort Emergence: PR #11 makes it possible, but this game was past it.
- Brewing the Knowledge Brew (needs Alchemy 19; only the recipe was fetched).
- Most job-board errands and side towns.
- The Troglo Temple at full strength: it was played before PR #10, when its
  hordlings and haakai never arrived.
- Anything on a screen: the harness drives the rules, not the browser's buttons and dialogs.
