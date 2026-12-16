import { describe, expect, it } from "vitest";
import { lookupAll } from "./countryLookup";

const fast = { delayMs: 0 };

describe("lookupAll", () => {
  it("reports every answer", async () => {
    const found = {};
    const failed = await lookupAll(["a", "b", "c"], async (id) => id.toUpperCase(), (id, v) => (found[id] = v), fast);
    expect(found).toEqual({ a: "A", b: "B", c: "C" });
    expect(failed).toEqual([]);
  });

  it("retries a failed lookup until it answers", async () => {
    let calls = 0;
    const found = {};
    const failed = await lookupAll(
      ["a"],
      async () => {
        if (++calls < 3) throw new Error("429");
        return "ITA";
      },
      (id, v) => (found[id] = v),
      fast,
    );
    expect(found).toEqual({ a: "ITA" });
    expect(calls).toBe(3);
    expect(failed).toEqual([]);
  });

  it("gives up after the allowed tries and returns the id", async () => {
    let calls = 0;
    const failed = await lookupAll(["a", "b"], async (id) => {
      if (id === "a") {
        calls++;
        throw new Error("429");
      }
      return "X";
    }, () => {}, { ...fast, tries: 2 });
    expect(failed).toEqual(["a"]);
    expect(calls).toBe(2);
  });

  it("does not retry an answer without a value", async () => {
    let calls = 0;
    const found = {};
    await lookupAll(["a"], async () => (calls++, null), (id, v) => (found[id] = v), fast);
    expect(calls).toBe(1);
    expect(found).toEqual({});
  });

  it("never has more lookups running than the limit", async () => {
    let running = 0;
    let peak = 0;
    await lookupAll(
      Array.from({ length: 12 }, (_, i) => `id${i}`),
      async () => {
        peak = Math.max(peak, ++running);
        await new Promise((r) => setTimeout(r, 1));
        running--;
        return "X";
      },
      () => {},
      { ...fast, concurrency: 3 },
    );
    expect(peak).toBe(3);
  });
});
