import { describe, expect, it } from "vitest";
import { buildMatches } from "./worker";

const main = {
  id: 1,
  type: "matchup",
  status: "pending",
  isLive: false,
  startTime: "2026-11-29T11:30:00Z",
  participants: [
    { alignment: "home", name: "Udinese" },
    { alignment: "away", name: "Fiorentina" },
  ],
};
const special = (id, description, participants) => ({
  id,
  parentId: 1,
  special: { description },
  participants,
});

const matchups = [
  main,
  special(3, "Both Teams To Score?", [
    { id: 30, name: "Yes" },
    { id: 31, name: "No" },
  ]),
  special(4, "Draw No Bet", [
    { id: 40, name: "Udinese" },
    { id: 41, name: "Fiorentina" },
  ]),
  { ...main, id: 9, isLive: true },
];

const markets = [
  {
    matchupId: 1,
    period: 0,
    type: "moneyline",
    status: "open",
    prices: [
      { designation: "home", price: 220 },
      { designation: "away", price: 128 },
      { designation: "draw", price: 257 },
    ],
  },
  {
    matchupId: 1,
    period: 0,
    type: "total",
    status: "open",
    prices: [
      { designation: "over", points: 2.5, price: -133 },
      { designation: "under", points: 2.5, price: 117 },
    ],
  },
  {
    matchupId: 1,
    period: 0,
    type: "total",
    status: "open",
    prices: [
      { designation: "over", points: 2.75, price: -110 },
      { designation: "under", points: 2.75, price: -110 },
    ],
  },
  {
    matchupId: 1,
    period: 1,
    type: "moneyline",
    status: "open",
    prices: [{ designation: "home", price: 999 }],
  },
  {
    matchupId: 3,
    period: 0,
    type: "moneyline",
    prices: [
      { participantId: 30, price: -167 },
      { participantId: 31, price: 142 },
    ],
  },
  {
    matchupId: 4,
    period: 0,
    type: "moneyline",
    prices: [
      { participantId: 40, price: 131 },
      { participantId: 41, price: -153 },
    ],
  },
];

describe("buildMatches", () => {
  const [match, ...rest] = buildMatches(matchups, markets);

  it("returns only the pre-match fixture, not the live one", () => {
    expect(rest).toHaveLength(0);
    expect(match).toMatchObject({ id: 1, home: "Udinese", away: "Fiorentina" });
  });

  it("converts American odds to decimal", () => {
    expect(match.odds).toMatchObject({ 1: 3.2, X: 3.57, 2: 2.28 });
    expect(match.odds["O2.5"]).toBe(1.75);
    expect(match.odds["U2.5"]).toBe(2.17);
  });

  it("maps specials to the right selections", () => {
    expect(match.odds).toMatchObject({
      GG: 1.6,
      NG: 2.42,
      DNB1: 2.31,
      DNB2: 1.65,
    });
  });

  it("ignores untracked total lines and non full-time markets", () => {
    expect(match.odds["O2.75"]).toBeUndefined();
    expect(match.odds[1]).toBe(3.2);
  });
});
