import { describe, expect, it } from "vitest";
import { afterDetails, shouldFetchDetails } from "./detailsPolicy";

describe("shouldFetchDetails", () => {
  const base = { started: true, beingFetched: false, done: false };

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
});

describe("afterDetails", () => {
  it("finished and complete: stop asking and persist it", () => {
    expect(afterDetails({ complete: true, finished: true })).toEqual({ done: true, persist: true });
  });
  it("finished but incomplete: stop asking this visit, but do not persist (retried next load)", () => {
    expect(afterDetails({ complete: false, finished: true })).toEqual({ done: true, persist: false });
  });
  it("live: keep asking every poll and persist nothing, even if complete", () => {
    expect(afterDetails({ complete: true, finished: false })).toEqual({ done: false, persist: false });
    expect(afterDetails({ complete: false, finished: false })).toEqual({ done: false, persist: false });
  });
});
