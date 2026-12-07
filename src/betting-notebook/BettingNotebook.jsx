import { Fragment, useEffect, useMemo, useState } from "react";
import { HiExclamationTriangle, HiXMark } from "react-icons/hi2";
import PageHeader from "../components/PageHeader";
import { SearchInput } from "../components/SearchInput";
import { DateNavigator } from "../components/DateNavigator";
import { CollapsibleCard } from "../components/CollapsibleCard";
import { usePageIcon } from "../hooks/usePageIcon";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { getAppIcon } from "../config/appIcons";
import { getLocalDateString } from "../utils/date";
import { readJsonObject } from "../utils/storage";
import { usePinnacleMatches } from "./hooks/usePinnacleMatches";

const STORAGE_KEY = "betting-notebook-slip";

// Saved picks come back only if they are well formed and the match has not
// started yet, so the slip never carries finished games or old totals.
function loadPicks() {
  const now = Date.now();
  return Object.fromEntries(
    Object.entries(readJsonObject(STORAGE_KEY)).filter(
      ([, p]) => typeof p?.odd === "number" && new Date(p.startTime).getTime() > now,
    ),
  );
}

// One entry per odds column: `key` indexes match.odds, `short` is the column
// header, `text` is how the selection reads in the slip.
const COLUMNS = [
  { market: "1X2", key: "1", short: "1", text: "1" },
  { market: "1X2", key: "X", short: "X", text: "X" },
  { market: "1X2", key: "2", short: "2", text: "2" },
  { market: "DNB", key: "DNB1", short: "DNB 1", text: "1" },
  { market: "DNB", key: "DNB2", short: "DNB 2", text: "2" },
  { market: "GG/NG", key: "GG", short: "GG", text: "GG" },
  { market: "GG/NG", key: "NG", short: "NG", text: "NG" },
  { market: "O/U 2.5", key: "O2.5", short: "O 2.5", text: "Over" },
  { market: "O/U 2.5", key: "U2.5", short: "U 2.5", text: "Under" },
];

// Odds grouped by market, for the stacked (mobile) layout.
const MARKETS = COLUMNS.reduce((markets, col) => {
  const last = markets[markets.length - 1];
  if (last?.market === col.market) last.cols.push(col);
  else markets.push({ market: col.market, cols: [col] });
  return markets;
}, []);

// From 1280px up (the table needs about 650px next to the slip) the odds sit in
// one table row; below it each match stacks its markets. Only one of the two
// layouts is rendered. Tailwind needs the full class string: one 3.2rem track
// per COLUMNS entry (grouped by market) with a 1rem spacer between markets.
const TABLE_QUERY = "(min-width: 1280px)";
const ROW_GRID =
  "grid grid-cols-[minmax(9rem,1fr)_repeat(3,3.2rem)_1rem_repeat(2,3.2rem)_1rem_repeat(2,3.2rem)_1rem_repeat(2,3.2rem)] items-center";

function OddButton({ odd, selected, onClick, label }) {
  const missing = odd === undefined;
  return (
    <button
      onClick={onClick}
      disabled={missing}
      aria-pressed={selected}
      className={`w-full rounded-md text-[11px] font-mono ${
        label ? "h-9 flex items-center justify-between px-2" : "h-7"
      } ${
        missing
          ? "text-primary/20 cursor-default"
          : `cursor-pointer ${
              selected
                ? "accentButton"
                : // solid fill + accent border so the hovered odd stands out on its own
                  "defaultButton hover:!bg-opacity-100 hover:border-secondary/60"
            }`
      }`}
    >
      {label && <span className="text-primary/50">{label}</span>}
      {missing ? "–" : odd.toFixed(2)}
    </button>
  );
}

// Renders one cell per column, with a vertical divider (filling the spacer
// track, bridging the row padding) before each market except the first.
function columnCells(renderCell) {
  return COLUMNS.map((col, i) => (
    <Fragment key={col.key}>
      {i > 0 && col.market !== COLUMNS[i - 1].market && (
        <span
          aria-hidden
          className="mx-auto w-px self-stretch -my-2 bg-primary/15"
        />
      )}
      {renderCell(col)}
    </Fragment>
  ));
}

function formatTime(startTime) {
  return new Date(startTime).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function BettingNotebook() {
  usePageIcon(getAppIcon("betting-notebook"));

  const todayStr = getLocalDateString();
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [searchQuery, setSearchQuery] = useState("");
  const [picks, setPicks] = useState(loadPicks);
  const [collapsedGroups, setCollapsedGroups] = useState({});
  const [slipCollapsed, setSlipCollapsed] = useState(false);
  const isTable = useMediaQuery(TABLE_QUERY);

  const { leagues, failedLeagues, loading, failed } = usePinnacleMatches();

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(picks));
    } catch {
      // storage unavailable (private mode, quota): slip still works in memory
    }
  }, [picks]);

  // One selection per match: a different odd replaces it, the same odd removes it.
  function togglePick(match, leagueName, col) {
    setPicks((prev) => {
      if (prev[match.id]?.key === col.key) {
        const next = { ...prev };
        delete next[match.id];
        return next;
      }
      return {
        ...prev,
        [match.id]: {
          matchId: match.id,
          homeName: match.home,
          awayName: match.away,
          leagueName,
          startTime: match.startTime,
          market: col.market,
          key: col.key,
          text: col.text,
          odd: match.odds[col.key],
          addedAt: prev[match.id]?.addedAt ?? Date.now(),
        },
      };
    });
  }

  function removePick(matchId) {
    setPicks((prev) => {
      const next = { ...prev };
      delete next[matchId];
      return next;
    });
  }

  // Odds move: a pick shows the current price when the loaded odds have it,
  // otherwise the price it was saved with.
  const pickList = useMemo(() => {
    const byId = new Map(leagues.flatMap((l) => l.matches).map((m) => [m.id, m]));
    return Object.values(picks)
      .map((p) => ({ ...p, odd: byId.get(p.matchId)?.odds[p.key] ?? p.odd }))
      .sort((a, b) => (a.addedAt ?? 0) - (b.addedAt ?? 0));
  }, [picks, leagues]);
  const totalOdds = pickList.reduce((acc, p) => acc * p.odd, 1);

  async function copySlip() {
    const lines = pickList.map(
      (p) =>
        `${p.homeName} vs ${p.awayName} — ${p.market} ${p.text} @ ${p.odd.toFixed(2)}`,
    );
    lines.push(`Total odds: ${totalOdds.toFixed(2)}`);
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
    } catch {
      // clipboard unavailable, slip text is still visible for manual copy
    }
  }

  const q = searchQuery.trim().toLowerCase();
  const groupedLeagues = leagues
    .map((league) => ({
      ...league,
      matches: league.matches.filter(
        (m) =>
          getLocalDateString(new Date(m.startTime)) === selectedDate &&
          (q === "" ||
            m.home.toLowerCase().includes(q) ||
            m.away.toLowerCase().includes(q) ||
            league.name.toLowerCase().includes(q)),
      ),
    }))
    .filter((league) => league.matches.length > 0);

  function toggleCollapseGroup(name) {
    setCollapsedGroups((prev) => ({ ...prev, [name]: !prev[name] }));
  }

  const clearButtonClass =
    "text-[10px] font-semibold px-2 py-1 rounded text-primary/70 hover:text-primary hover:bg-background-darker border border-background-dark/60 bg-background-dark/50 cursor-pointer";

  return (
    <div className="w-[80%] mx-auto font-sans pt-4 pb-6 h-screen flex flex-col overflow-hidden">
      <PageHeader className="mb-16">
        <span>Betting Notebook</span>
      </PageHeader>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-shrink-0">
        <SearchInput
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search teams or leagues..."
        />
        <div className="flex items-center gap-2 [&>*:first-child]:flex-1 sm:[&>*:first-child]:flex-none">
          <DateNavigator date={selectedDate} onChange={setSelectedDate} />
          {failedLeagues.length > 0 && (
            // Red icon beside the date picker; the list shows on hover or focus.
            <div className="group relative flex-shrink-0">
              <button
                type="button"
                aria-label={`Couldn't load: ${failedLeagues.join(", ")}`}
                className="flex h-[30px] w-[30px] cursor-help items-center justify-center rounded-md border border-red-500/40 bg-red-500/10 text-red-500"
              >
                <HiExclamationTriangle className="h-4 w-4" />
              </button>
              <div
                role="tooltip"
                className="absolute right-0 top-full z-30 mt-2 hidden w-60 rounded-md border border-background-dark bg-background p-3 text-[11px] shadow-lg group-hover:block group-focus-within:block"
              >
                <p className="font-semibold">
                  Couldn't load {failedLeagues.length}{" "}
                  {failedLeagues.length === 1 ? "league" : "leagues"}
                </p>
                <ul className="mt-1.5 max-h-48 list-disc space-y-0.5 overflow-y-auto pl-4 text-primary/70">
                  {failedLeagues.map((name) => (
                    <li key={name}>{name}</li>
                  ))}
                </ul>
                <p className="mt-2 text-primary/50">
                  Matches may be missing. Reload to try again.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_18rem] gap-4 mt-4 flex-1 min-h-0">
        <div className="min-h-0 overflow-y-auto no-scrollbar pr-1">
          {groupedLeagues.length === 0 && (
            <CollapsibleCard
              title={loading ? "Loading odds..." : "No matches found"}
              isCollapsed={false}
              onToggleCollapse={() => {}}
            >
              <div className="p-8 text-center">
                <p className="text-[11px] text-primary/50 font-medium">
                  {failed
                    ? "Could not load odds. Check your connection or try again later."
                    : loading
                      ? "Fetching the latest Pinnacle odds."
                      : "No matches for this date."}
                </p>
              </div>
            </CollapsibleCard>
          )}

          <div className="flex flex-col gap-4">
            {groupedLeagues.map((league) => (
              <CollapsibleCard
                key={league.name}
                title={league.name}
                badge={
                  <span className="text-xs text-primary/50 font-mono">
                    ({league.matches.length})
                  </span>
                }
                isCollapsed={!!collapsedGroups[league.name]}
                onToggleCollapse={() => toggleCollapseGroup(league.name)}
              >
                <div className="overflow-x-auto no-scrollbar">
                  <div className={isTable ? "min-w-max" : undefined}>
                    {isTable && (
                      <div className={`${ROW_GRID} px-3 py-2 text-[10px] font-mono text-primary/50`}>
                        <span />
                        {columnCells((col) => (
                          <span className="text-center">{col.short}</span>
                        ))}
                      </div>
                    )}

                    <div className="divide-y divide-background-light/30 border-t border-background-light/30">
                      {league.matches.map((match) => (
                        <div
                          key={match.id}
                          className={`${isTable ? ROW_GRID : "flex flex-col gap-3"} px-3 py-2`}
                        >
                          <div
                            className={`min-w-0 ${
                              isTable ? "pr-2" : "flex items-baseline justify-between gap-2"
                            }`}
                          >
                            <p className={`text-xs font-semibold ${isTable ? "truncate" : ""}`}>
                              {match.home} vs {match.away}
                            </p>
                            <p className="text-[10px] font-mono text-primary/50 flex-shrink-0">
                              {formatTime(match.startTime)}
                            </p>
                          </div>

                          {isTable ? (
                            columnCells((col) => (
                              <div className="px-0.5">
                                <OddButton
                                  odd={match.odds[col.key]}
                                  selected={picks[match.id]?.key === col.key}
                                  onClick={() => togglePick(match, league.name, col)}
                                />
                              </div>
                            ))
                          ) : (
                            <div className="flex flex-col gap-1.5">
                              {MARKETS.map((group) => (
                                <div key={group.market} className="flex items-center gap-2">
                                  <span className="w-14 flex-shrink-0 text-[10px] font-mono text-primary/50">
                                    {group.market}
                                  </span>
                                  <div className="flex flex-1 gap-1">
                                    {group.cols.map((col) => (
                                      <div key={col.key} className="flex-1 min-w-0">
                                        <OddButton
                                          label={col.text}
                                          odd={match.odds[col.key]}
                                          selected={picks[match.id]?.key === col.key}
                                          onClick={() => togglePick(match, league.name, col)}
                                        />
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </CollapsibleCard>
            ))}
          </div>
        </div>

        <div className="min-h-0 flex flex-col">
          <CollapsibleCard
            title="Bet Slip"
            badge={
              <span className="text-xs text-primary/50 font-mono">
                ({pickList.length})
              </span>
            }
            actions={
              pickList.length > 0 && (
                <>
                  <button onClick={copySlip} className={clearButtonClass}>
                    Copy
                  </button>
                  <button onClick={() => setPicks({})} className={clearButtonClass}>
                    Clear
                  </button>
                </>
              )
            }
            isCollapsed={slipCollapsed}
            onToggleCollapse={() => setSlipCollapsed((c) => !c)}
            customClasses="flex flex-col"
          >
            <div className="flex h-full min-h-0 flex-col">
              {pickList.length === 0 ? (
                <div className="p-6 text-center">
                  <p className="text-[11px] text-primary/50 font-medium">
                    Click an odd to add it to the slip.
                  </p>
                </div>
              ) : (
                <>
                  <div className="min-h-0 flex-1 overflow-y-auto divide-y divide-background-light/30">
                    {pickList.map((p) => (
                      <div key={p.matchId} className="p-3 flex flex-col gap-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold truncate">
                            {p.homeName} vs {p.awayName}
                          </p>
                          <button
                            onClick={() => removePick(p.matchId)}
                            aria-label="Remove from slip"
                            className="p-1 text-primary/50 hover:text-primary cursor-pointer flex-shrink-0"
                          >
                            <HiXMark className="h-4 w-4" />
                          </button>
                        </div>
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-[11px] text-primary/70">
                            <span className="font-mono text-primary/50">{p.market}</span>{" "}
                            <span className="font-semibold text-secondary">{p.text}</span>
                          </span>
                          <span className="text-xs font-mono font-semibold">
                            {p.odd.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="flex-shrink-0 p-3 border-t border-background-light/30 flex items-baseline justify-between text-xs">
                    <span className="text-primary/60">Total odds</span>
                    <span className="font-mono font-semibold">
                      {totalOdds.toFixed(2)}
                    </span>
                  </div>
                </>
              )}
            </div>
          </CollapsibleCard>
        </div>
      </div>
    </div>
  );
}
