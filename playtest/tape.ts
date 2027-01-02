/**
 * Everything the player can do to the game goes through here, one named,
 * JSON-sized operation at a time, and is written to a tape. `perform` is the
 * only code that acts, live and on replay alike, so a tape plays a stretch of
 * the game again move for move without any of the player's judgement: it
 * doubles as a regression test for the engine (`run.ts replay`).
 */
import type { Location } from '../src/core/location';
import { ItemType, type Item } from '../src/data/item';
import type { Spell } from '../src/data/spell';
import type { Skill } from '../src/universe/skills';
import { takeAp } from '../src/game/combat';
import { SpendXp, XpMode } from '../src/game/createPc';
import { handleItemShopAction } from '../src/game/itemShop';
import { useItem } from '../src/game/itemUse';
import type { GameSession } from '../src/game/session';
import { combatCastCheck, combatCastSpell } from '../src/game/spellCombat';
import { castCollected, doCombatCast, placeTarget } from '../src/game/spellCombatTarget';
import { castTownSpell } from '../src/game/spellTarget';
import { dropItemAt, handleDropItem } from '../src/game/giveDrop';
import { GiveStatus, giveItem } from '../src/universe/inventory';
import { skillNames } from '../src/data/enumTags';

export type Op = [string, ...unknown[]];
export interface Tape { ops: Op[]; answers: (number | string)[] }
type L = Location;

export async function settleGame(session: GameSession): Promise<void> {
  for (let i = 0; i < 20000; i++) {
    await session.settled();
    if (!session.busy && !session.specials!.busy) return;
    await new Promise((r) => setImmediate(r));
  }
  throw new Error('the game never settled');
}

const DIRECT = new Set(['move', 'pause', 'wait', 'rest', 'parry', 'startCombat', 'endCombat', 'combatMove', 'handleMissile', 'fireMissileAt', 'switchPc',
  'handleUseSpace', 'adjTownLook', 'chooseTalkNode', 'buyShopItem', 'endTalkMode', 'endShopMode', 'toggleEquip', 'afterPartyTurn', 'pickLock', 'bashDoor',
  'monsterActionsCombat', 'useSpecItem']);

/** Do one operation to the game. */
export function perform(session: GameSession, op: Op): unknown {
  const { univ } = session; const [name, ...a] = op; const party = univ.party;
  if (DIRECT.has(name)) return (session as unknown as Record<string, (...x: unknown[]) => unknown>)[name]!(...a);
  switch (name) {
    case 'settle': return settleGame(session);
    case 'talkTo': session.center = { ...party.townLoc }; return session.talkTo(a[0] as L);
    case 'castTownSpell': univ.curPc = a[0] as number; if (a[2] !== null) session.spellTarget = a[2] as number; return session.castTownSpell(a[0] as number, a[1] as Spell);
    case 'aimTown': return castTownSpell(session, a[0] as L);
    case 'reach': return session.reachableItems(a[0] as L);
    case 'take': return session.takeItem((univ.town ?? univ.departedTown)!.items[a[0] as number]!, a[1] as number);
    case 'shopFor': session.switchPc(a[0] as number); return session.shop?.setUpArray();
    case 'closeItemShop': session.itemShop = null; return undefined;
    case 'itemShop': return session.itemShop ? handleItemShopAction(univ, session.itemShop, a[0] as number, a[1] as number) : 'refused';
    case 'train': { const st = new SpendXp(univ, a[0] as number, XpMode.TRAIN); for (const sk of a[1] as Skill[]) st.click(`${(skillNames as readonly string[])[sk]}-p`); st.keep(); return undefined; }
    case 'give': {
      const from = party.pcs[a[0] as number]!; const i = a[1] as number; const it: Item = from.items[i]!;
      if (!it.variety || giveItem(party.pcs[a[2] as number]!, party, it).status !== GiveStatus.OK) return false;
      from.items.splice(i, 1); from.equip.splice(i, 1); from.items.push({ ...it, variety: ItemType.NO_ITEM }); from.equip.push(false); return true;
    }
    case 'drop': univ.curPc = a[0] as number; return handleDropItem(session, a[0] as number, a[1] as number, null).then(() => dropItemAt(session, { ...party.townLoc }, null));
    case 'useItem': univ.curPc = a[0] as number; return useItem(session, a[0] as number, a[1] as number);
    case 'takeAp': return takeAp(univ, a[0] as number);
    case 'castCheck': return combatCastCheck(session, a[0] as Skill);
    case 'combatCast': if (a[1] !== null) session.spellTarget = a[1] as number; return combatCastSpell(session, a[0] as Spell);
    case 'aimCombat': return doCombatCast(session, a[0] as L);
    case 'addTarget': return placeTarget(session, a[0] as L);
    case 'castTargets': return castCollected(session);
    default: throw new Error(`no such operation: ${name}`);
  }
}

/** `act.move(d)` and the rest: record, then perform. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Act = any;
/** `inside`: whether the operation is made from within another (a lock picked as a step is being taken); those are marked `@`. */
export function recorder(session: GameSession, tape: Tape, inside: () => boolean): Act {
  return new Proxy({} as Act, {
    get: (_t, name: string) => (...a: unknown[]) => { const op: Op = [name, ...a.map((v) => (v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) as unknown : v ?? null))]; while (op.length > 1 && op[op.length - 1] === null && DIRECT.has(name)) op.pop(); tape.ops.push(inside() ? [`@${name}`, ...op.slice(1)] : op); return perform(session, op); },
  });
}
