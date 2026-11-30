import { afterEach, expect, it, vi } from "vitest";
import { signFotmob } from "./fotmob-sign";

afterEach(() => vi.useRealTimers());

it("signs the exact URL the way FotMob's web app does", () => {
  vi.useFakeTimers();
  vi.setSystemTime(1796044215903);
  // Token captured from a real FotMob request for this URL and timestamp.
  expect(signFotmob("/api/data/matchDetails?matchId=5749765")).toBe(
    "eyJib2R5Ijp7InVybCI6Ii9hcGkvZGF0YS9tYXRjaERldGFpbHM/bWF0Y2hJZD01NzQ5NzY1IiwiY29kZSI6MTc5NjA0NDIxNTkwMywiZm9vIjoicHJvZHVjdGlvbjo2NmU1Mzg5MmJjYmYwZTIxOWM3M2I5ZDJmYzMwNTViZDk0NTc4ZGE4IiwiYnVpbGRUaW1lIjoiMTc5NjA0MTMzNzQxNCJ9LCJzaWduYXR1cmUiOiIzN0NEQTU4RDNCRTkyM0E5Njk3MTVGRkE3MUEwRDk1QiJ9",
  );
});
