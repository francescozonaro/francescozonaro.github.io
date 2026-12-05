// Pill with a count for a card header; nothing when there is nothing to count.
export function CountBadge({ count }) {
  if (!(count > 0)) return null;
  return (
    <span className="text-[11px] font-semibold text-secondary bg-secondary/10 px-2 py-0.5 rounded-full ml-1 font-mono">
      {count}
    </span>
  );
}
