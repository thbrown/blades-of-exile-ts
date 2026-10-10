import { afterEach, describe, expect, it } from 'vitest';
import { animClear, animPending, paced } from '../src/game/anim';
import { FIRE_FLIGHT_MS, missileMs, runAMissile } from '../src/game/missileAnim';

/**
 * 1997's `do_missile_anim` (and Exile III's) holds a shot until its launch
 * sound has played: `pause_len + 40` ms from the start, 660 for sound 11.
 * OBoE dropped it; this port keeps the original's — except for fire (sound
 * 11), which play-testing found slow before its blast's roar (DIVERGENCES §63).
 */
describe("a missile's hold for its sound", () => {
  afterEach(() => animClear());

  it('holds an arrow for its whoosh, a fire shot for its quick flight, and a plain one for its flight', () => {
    runAMissile({ x: 1, y: 1 }, { x: 5, y: 5 }, 2, 1, 12);
    expect(animPending()).toBeGreaterThanOrEqual(paced(450) - 5);
    animClear();
    runAMissile({ x: 1, y: 1 }, { x: 5, y: 5 }, 2, 1, 11);
    expect(animPending()).toBeLessThanOrEqual(paced(FIRE_FLIGHT_MS) + 5);
    expect(animPending()).toBeGreaterThanOrEqual(paced(FIRE_FLIGHT_MS) - 5);
    animClear();
    runAMissile({ x: 1, y: 1 }, { x: 5, y: 5 }, 2, 1, 5);
    expect(animPending()).toBeLessThanOrEqual(missileMs() + 5);
  });
});
