import { expect, it } from "vitest";
import { countryOf } from "./countries";

it("knows PitchAPI's FIFA-style codes, in any letter case", () => {
  expect(["GER", "NED", "SUI", "DEN", "POR", "CRO", "ENG", "SCO"].map((c) => countryOf(c)?.name)).toEqual([
    "Germany", "Netherlands", "Switzerland", "Denmark", "Portugal", "Croatia", "England", "Scotland",
  ]);
  expect(countryOf("ger").code).toBe("GER");
  expect(countryOf("ZZZ")).toBeNull();
});
