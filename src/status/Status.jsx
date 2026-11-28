import { useCallback, useEffect, useState } from "react";
import { HiArrowPath } from "react-icons/hi2";
import PageHeader from "../components/PageHeader";
import { SearchInput } from "../components/SearchInput";
import { CollapsibleCard } from "../components/CollapsibleCard";
import { usePageIcon } from "../hooks/usePageIcon";
import { getAppIcon } from "../config/appIcons";
import { checkWorker } from "./checkWorker";
import { WORKERS } from "./workers";

const WORKERS_CARD_TITLE = "Cloudflare Workers";

// Pulsing dot: grey while checking, green when up, red when down.
function StatusDot({ result }) {
  const color = !result
    ? "bg-primary/40"
    : result.up
      ? "bg-emerald-500"
      : "bg-red-500";
  return (
    <span className="relative flex h-2.5 w-2.5 flex-shrink-0">
      <span
        className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 ${color}`}
      />
      <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${color}`} />
    </span>
  );
}

// A 4xx still counts as up (the worker answered); spell it out so the code
// isn't read as plain success.
function describe(result) {
  if (!result) return "checking...";
  if (!result.up) {
    return result.status ? `down · ${result.status}` : "down · no response";
  }
  const meaning =
    result.status < 300
      ? "OK"
      : result.status === 400
        ? "bad request"
        : "reachable";
  return `${result.status} ${meaning} · ${result.ms} ms`;
}

const LAST_OK_KEY = "status-workers-last-ok";

// worker name -> timestamp of its latest successful check, kept across visits
function loadLastOk() {
  try {
    const parsed = JSON.parse(localStorage.getItem(LAST_OK_KEY));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed
      : {};
  } catch {
    return {};
  }
}

function formatLastOk(timestamp) {
  if (!timestamp) return "last OK: never";
  const date = new Date(timestamp);
  const time = date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const sameDay = date.toDateString() === new Date().toDateString();
  return `last OK: ${
    sameDay
      ? time
      : `${date.toLocaleDateString([], { day: "numeric", month: "short" })} ${time}`
  }`;
}

export default function Status() {
  usePageIcon(getAppIcon("status"));

  const [searchQuery, setSearchQuery] = useState("");
  const [workersCollapsed, setWorkersCollapsed] = useState(false);
  // worker name -> { up, status, ms }; a missing entry means "still checking"
  const [results, setResults] = useState({});

  const [lastOk, setLastOk] = useState(loadLastOk);

  useEffect(() => {
    try {
      localStorage.setItem(LAST_OK_KEY, JSON.stringify(lastOk));
    } catch {
      // storage unavailable (private mode, quota): shown for this visit only
    }
  }, [lastOk]);

  const check = useCallback((worker) => {
    checkWorker(worker.ping()).then((r) => {
      setResults((prev) => ({ ...prev, [worker.name]: r }));
      if (r.up) setLastOk((prev) => ({ ...prev, [worker.name]: Date.now() }));
    });
  }, []);

  // Checked once per page load; the buttons check again on demand.
  useEffect(() => {
    WORKERS.forEach(check);
  }, [check]);

  function recheckOne(worker) {
    setResults((prev) => {
      const next = { ...prev };
      delete next[worker.name];
      return next;
    });
    check(worker);
  }

  function recheckAll() {
    setResults({});
    WORKERS.forEach(check);
  }

  const q = searchQuery.trim().toLowerCase();
  const titleMatches = WORKERS_CARD_TITLE.toLowerCase().includes(q);
  const visibleWorkers =
    q === "" || titleMatches
      ? WORKERS
      : WORKERS.filter(
          (w) =>
            w.name.toLowerCase().includes(q) ||
            w.usedBy.toLowerCase().includes(q),
        );

  const checking = WORKERS.some((w) => !results[w.name]);
  const upCount = WORKERS.filter((w) => results[w.name]?.up).length;

  return (
    <div className="w-[80%] mx-auto font-sans pt-4 pb-6 flex flex-col">
      <PageHeader className="mb-16">
        <span>Status</span>
      </PageHeader>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-shrink-0">
        <SearchInput
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search..."
        />
        <button
          onClick={recheckAll}
          disabled={checking}
          className="cardComponent smallEnlarge iconButton justify-center font-semibold text-primary disabled:opacity-60"
        >
          <HiArrowPath className={`h-4 w-4 ${checking ? "animate-spin" : ""}`} />
          Recheck all
        </button>
      </div>

      <div className="mt-4 flex flex-col gap-4">
        {visibleWorkers.length === 0 && (
          <p className="text-[11px] text-center text-primary/50 font-medium">
            Nothing matches your search.
          </p>
        )}

        {visibleWorkers.length > 0 && (
          <CollapsibleCard
            title={WORKERS_CARD_TITLE}
            badge={
              <span className="text-xs text-primary/50 font-mono">
                {checking ? "checking..." : `(${upCount}/${WORKERS.length} up)`}
              </span>
            }
            isCollapsed={workersCollapsed}
            onToggleCollapse={() => setWorkersCollapsed((c) => !c)}
          >
            <div className="divide-y divide-background-light/30">
              {visibleWorkers.map((w) => {
                const result = results[w.name];
                return (
                  <div
                    key={w.name}
                    className="p-3 flex flex-wrap items-center gap-x-3 gap-y-2"
                  >
                    {/* on phones the status wraps under the name instead of squeezing it */}
                    <div className="flex min-w-0 basis-full items-center gap-3 sm:flex-1 sm:basis-0">
                      <StatusDot result={result} />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold truncate">{w.name}</p>
                        <p className="text-[10px] font-mono text-primary/50 truncate">
                          {w.usedBy} &middot; {w.ping().replace(/^https?:\/\//, "")}
                        </p>
                      </div>
                    </div>
                    <div className="flex w-full items-center justify-between gap-3 pl-[1.375rem] sm:w-auto sm:pl-0">
                      <div className="flex-shrink-0 text-left sm:text-right font-mono">
                        <p className="text-[11px] text-primary/60">
                          {describe(result)}
                        </p>
                        <p className="text-[10px] text-primary/40">
                          {formatLastOk(lastOk[w.name])}
                        </p>
                      </div>
                      <button
                        onClick={() => recheckOne(w)}
                        disabled={!result}
                        aria-label={`Recheck ${w.name}`}
                        title={`Recheck ${w.name}`}
                        className="cardComponent smallEnlarge iconButton !px-2 flex-shrink-0 text-primary disabled:opacity-60"
                      >
                        <HiArrowPath
                          className={`h-3.5 w-3.5 ${result ? "" : "animate-spin"}`}
                        />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </CollapsibleCard>
        )}
      </div>
    </div>
  );
}
