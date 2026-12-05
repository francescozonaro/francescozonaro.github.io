// Centered "nothing here" message for the body of a card.
export function EmptyState({ title, hint }) {
  return (
    <div className="flex flex-col items-center justify-center text-center gap-1 p-3.5 py-8">
      <p className="text-[11px] text-primary/50 font-medium">{title}</p>
      <p className="text-[10px] text-primary/35">{hint}</p>
    </div>
  );
}
