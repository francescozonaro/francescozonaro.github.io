import { afterEach, describe, expect, it, vi } from "vitest";
import { readJsonObject } from "./storage";

afterEach(() => vi.unstubAllGlobals());

const storing = (value) =>
  vi.stubGlobal("localStorage", { getItem: () => value });

describe("readJsonObject", () => {
  it("returns a stored object", () => {
    storing('{"a":1}');
    expect(readJsonObject("k")).toEqual({ a: 1 });
  });

  it.each([
    ["nothing stored", null],
    ["corrupt text", "{oops"],
    ["an array", "[1,2]"],
    ["a string", '"hi"'],
    ["null", "null"],
  ])("gives {} for %s", (_label, value) => {
    storing(value);
    expect(readJsonObject("k")).toEqual({});
  });

  it("gives {} when storage itself throws", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("blocked");
      },
    });
    expect(readJsonObject("k")).toEqual({});
  });
});
