import { afterEach, describe, expect, it, vi } from "vitest";
import { currentPicks, loadPicks, STORAGE_KEY } from "./slip";

const NOW = Date.parse("2026-12-07T12:00:00Z");
const pick = (over) => ({ matchId: 1, key: "1", odd: 2, startTime: "2026-12-08T18:00:00Z", addedAt: 1, ...over });

afterEach(() => vi.unstubAllGlobals());

describe("loadPicks", () => {
  it("keeps upcoming picks, drops started and damaged ones", () => {
    const saved = {
      1: pick({ matchId: 1 }),
      2: pick({ matchId: 2, startTime: "2026-12-07T11:00:00Z" }), // already started
      3: pick({ matchId: 3, odd: undefined }), // damaged
      4: null,
    };
    vi.stubGlobal("localStorage", { getItem: (k) => (k === STORAGE_KEY ? JSON.stringify(saved) : null) });
    expect(Object.keys(loadPicks(NOW))).toEqual(["1"]);
  });
});

describe("currentPicks", () => {
  const leagues = [{ matches: [{ id: 1, odds: { 1: 2.5 } }] }];

  it("takes the current price and is not stale when the odds have it", () => {
    const [p] = currentPicks({ 1: pick() }, leagues, true);
    expect(p).toMatchObject({ odd: 2.5, stale: false });
  });

  it("keeps the saved price and marks it stale when the market is gone", () => {
    const [p] = currentPicks({ 1: pick({ key: "X" }) }, leagues, true);
    expect(p).toMatchObject({ odd: 2, stale: true });
  });

  it("does not call picks stale while the odds are still loading", () => {
    const [p] = currentPicks({ 1: pick() }, [], false);
    expect(p).toMatchObject({ odd: 2, stale: false });
  });

  it("orders picks by when they were added", () => {
    const list = currentPicks({ 1: pick({ addedAt: 5 }), 2: pick({ matchId: 2, addedAt: 3 }) }, leagues, true);
    expect(list.map((p) => p.matchId)).toEqual([2, 1]);
  });
});
