import { describe, expect, it } from "vitest";
import { DETAILS_REFRESH_MS, afterDetails, detailsKey, shouldFetchDetails } from "./detailsPolicy";

describe("shouldFetchDetails", () => {
  const base = { started: true, beingFetched: false, done: false, finished: false, last: undefined, now: 1_000_000, key: "live:0-0" };

  it("asks for a match that has started", () => {
    expect(shouldFetchDetails(base)).toBe(true);
  });
  it("asks for a 0-0 match too: its shots are on the map", () => {
    expect(shouldFetchDetails({ ...base })).toBe(true);
  });
  it("does not ask before the match starts", () => {
    expect(shouldFetchDetails({ ...base, started: false })).toBe(false);
  });
  it("does not ask while a request for the match is running", () => {
    expect(shouldFetchDetails({ ...base, beingFetched: true })).toBe(false);
  });
  it("does not ask again once the final data is in", () => {
    expect(shouldFetchDetails({ ...base, done: true })).toBe(false);
  });

  describe("a live match already asked once", () => {
    const asked = (agoMs, key = "live:0-0") => ({ ...base, last: { at: base.now - agoMs, key } });

    it("is not asked again while nothing changed, however long it has been", () => {
      expect(shouldFetchDetails(asked(DETAILS_REFRESH_MS * 5))).toBe(false);
    });
    it("is not asked again within the refresh time, even after a goal", () => {
      expect(shouldFetchDetails({ ...asked(DETAILS_REFRESH_MS - 1), key: "live:1-0" })).toBe(false);
    });
    it("is asked again once the refresh time has passed and a goal changed the score", () => {
      expect(shouldFetchDetails({ ...asked(DETAILS_REFRESH_MS), key: "live:1-0" })).toBe(true);
    });
    it("is asked again at once when it finishes: the final data should not wait", () => {
      expect(shouldFetchDetails({ ...asked(1000), finished: true, key: "finished:1-0" })).toBe(true);
    });
  });
});

describe("detailsKey", () => {
  const match = (finished, home, away) => ({ finished, home: { score: home }, away: { score: away } });

  it("changes with the score and when the match finishes", () => {
    const keys = [match(false, 0, 0), match(false, 1, 0), match(true, 1, 0)].map(detailsKey);
    expect(new Set(keys).size).toBe(3);
  });
});

describe("afterDetails", () => {
  it("finished and complete: stop asking and persist it", () => {
    expect(afterDetails({ complete: true, finished: true })).toEqual({ done: true, persist: true });
  });
  it("finished but incomplete: stop asking this visit, but do not persist (retried next load)", () => {
    expect(afterDetails({ complete: false, finished: true })).toEqual({ done: true, persist: false });
  });
  it("live: not done, and persist nothing even if complete", () => {
    expect(afterDetails({ complete: true, finished: false })).toEqual({ done: false, persist: false });
    expect(afterDetails({ complete: false, finished: false })).toEqual({ done: false, persist: false });
  });
});
