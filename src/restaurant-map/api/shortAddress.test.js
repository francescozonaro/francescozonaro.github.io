import { expect, it } from "vitest";
import { shortAddress } from "./shortAddress";

const display_name = "16, Via Roma, Centro, Crema, Italia";

it("keeps street, number and town", () => {
  const address = { road: "Via Roma", house_number: "16", town: "Crema", county: "Cremona" };
  expect(shortAddress({ address, display_name })).toBe("Via Roma 16, Crema");
  expect(shortAddress({ address: { road: "Via Roma", city: "Milano" }, display_name })).toBe(
    "Via Roma, Milano",
  );
});

it("keeps only the town without a street", () => {
  expect(shortAddress({ address: { town: "Crema" }, display_name })).toBe("Crema");
});

it("falls back to the full address without a town", () => {
  expect(shortAddress({ address: { road: "Via Roma" }, display_name })).toBe(display_name);
  expect(shortAddress({ display_name })).toBe(display_name);
});
