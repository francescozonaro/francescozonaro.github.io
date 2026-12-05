import { useState } from "react";
import { CollapsibleCard } from "./CollapsibleCard";
import { Skeleton } from "./Skeleton";
import { CountBadge } from "./CountBadge";
import { EmptyState } from "./EmptyState";

// Collapsible card with a count badge and a scrolling list of children
// (e.g. LinkRows). `count` of 0 shows the empty state instead, and `loading`
// shows placeholder rows until the data is there.
export function ListCard({
  title,
  count,
  emptyTitle,
  emptyHint,
  loading = false,
  children,
}) {
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <CollapsibleCard
      title={title}
      badge={<CountBadge count={count} />}
      isCollapsed={isCollapsed}
      onToggleCollapse={() => setIsCollapsed(!isCollapsed)}
    >
      {loading ? (
        <div className="divide-y divide-background-light/30">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="p-3 flex items-center justify-between gap-3"
            >
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3 w-3/4" />
                <Skeleton className="h-2.5 w-1/2" />
              </div>
              <Skeleton className="h-8 w-8 rounded-md flex-shrink-0" />
            </div>
          ))}
        </div>
      ) : count === 0 ? (
        <EmptyState title={emptyTitle} hint={emptyHint} />
      ) : (
        <div className="divide-y divide-background-light/30 max-h-72 overflow-y-auto no-scrollbar">
          {children}
        </div>
      )}
    </CollapsibleCard>
  );
}
