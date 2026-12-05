import { describe, expect, it } from "vitest";
import { afterDetails, shouldFetchDetails } from "./detailsPolicy";

describe("shouldFetchDetails", () => {
  const base = { totalGoals: 2, beingFetched: false, lastScore: undefined };

  it("asks when there are goals and nothing is known yet", () => {
    expect(shouldFetchDetails(base)).toBe(true);
  });
  it("does not ask for a 0-0 match", () => {
    expect(shouldFetchDetails({ ...base, totalGoals: 0 })).toBe(false);
  });
  it("does not ask while a request for the match is running", () => {
    expect(shouldFetchDetails({ ...base, beingFetched: true })).toBe(false);
  });
  it("does not ask again for a score we already have complete data for", () => {
    expect(shouldFetchDetails({ ...base, lastScore: 2 })).toBe(false);
  });
  it("asks again when the score has changed since the last complete answer", () => {
    expect(shouldFetchDetails({ ...base, totalGoals: 3, lastScore: 2 })).toBe(true);
  });
});

describe("afterDetails", () => {
  it("complete data: stop asking and persist it", () => {
    expect(afterDetails({ complete: true, finished: false })).toEqual({ rememberScore: true, persist: true });
  });
  it("finished but incomplete: stop asking this visit, but do not persist (retried next load)", () => {
    expect(afterDetails({ complete: false, finished: true })).toEqual({ rememberScore: true, persist: false });
  });
  it("live and incomplete: keep asking every poll, persist nothing", () => {
    expect(afterDetails({ complete: false, finished: false })).toEqual({ rememberScore: false, persist: false });
  });
});
