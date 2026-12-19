import { useMemo, useState } from "react";
import PageHeader from "../components/PageHeader";
import { SearchInput } from "../components/SearchInput";
import { DateNavigator } from "../components/DateNavigator";
import { usePageIcon } from "../hooks/usePageIcon";
import { getAppIcon } from "../config/appIcons";
import { ShotQualityWidget } from "./components/ShotQualityWidget";
import { ComebacksWidget } from "./components/ComebacksWidget";
import { ShotMapWidget } from "./components/ShotMapWidget";
import { GoalGlobeWidget } from "./components/GoalGlobeWidget";
import { GoalClockWidget } from "./components/GoalClockWidget";
import { Experiments, Goalmouth } from "./experiments/Experiments";
import { useMatchesForDate } from "./hooks/useMatchesForDate";
import { useMatchDetails } from "./hooks/useMatchDetails";
import { useHeldLoading } from "../hooks/useHeldLoading";
import { getLocalDateString } from "../utils/date";
import { isTrackedMatch } from "./utils/trackedLeagues";

export default function FootballCompanion() {
  usePageIcon(getAppIcon("football-companion"));

  const todayStr = getLocalDateString();
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [searchQuery, setSearchQuery] = useState("");

  const {
    matches,
    failed,
    loading: matchesLoading,
  } = useMatchesForDate(selectedDate);

  const trackedMatches = useMemo(
    () => matches.filter(isTrackedMatch),
    [matches],
  );
  const {
    detailsMap: matchDetailsMap,
    summaryMap,
    loading: detailsLoading,
  } = useMatchDetails(trackedMatches, selectedDate);
  const cardsLoading = useHeldLoading(matchesLoading || detailsLoading);
  let filteredMatches = trackedMatches;

  if (searchQuery.trim() !== "") {
    const q = searchQuery.trim().toLowerCase();
    filteredMatches = filteredMatches.filter(
      (m) =>
        m.home.name.toLowerCase().includes(q) ||
        m.away.name.toLowerCase().includes(q) ||
        m.leagueName.toLowerCase().includes(q),
    );
  }

  return (
    <div className="w-[80%] mx-auto font-sans pt-4 pb-6 flex flex-col">
      <PageHeader className="mb-16">
        <span>Football Companion</span>
      </PageHeader>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-shrink-0">
        <SearchInput
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search teams or leagues..."
        />
        <DateNavigator date={selectedDate} onChange={setSelectedDate} />
      </div>

      {failed && (
        <p className="mt-4 text-[11px] text-center text-primary/60 font-medium">
          Could not load matches. Check your connection or try again later.
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4 items-start">
        <div className="space-y-3">
          <ShotMapWidget
            matches={filteredMatches}
            summaryMap={summaryMap}
            loading={cardsLoading}
          />
          <Goalmouth
            matches={filteredMatches}
            detailsMap={matchDetailsMap}
            loading={cardsLoading}
          />
          <GoalGlobeWidget
            matches={filteredMatches}
            detailsMap={matchDetailsMap}
            loading={cardsLoading}
          />
        </div>

        <div className="space-y-3">
          <ShotQualityWidget
            matches={filteredMatches}
            matchDetailsMap={matchDetailsMap}
            loading={cardsLoading}
          />
          <ComebacksWidget
            matches={filteredMatches}
            matchDetailsMap={matchDetailsMap}
            summaryMap={summaryMap}
            loading={cardsLoading}
          />
          <GoalClockWidget
            matches={filteredMatches}
            detailsMap={matchDetailsMap}
            loading={cardsLoading}
          />
        </div>
      </div>

      <Experiments
        matches={filteredMatches}
        detailsMap={matchDetailsMap}
        summaryMap={summaryMap}
        loading={cardsLoading}
      />
    </div>
  );
}
