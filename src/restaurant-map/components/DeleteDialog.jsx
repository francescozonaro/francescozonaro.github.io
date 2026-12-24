import { useEffect, useRef } from "react";

// Asks before deleting. Cancel comes first, so it is the one focused on opening.
// Esc, Cancel and a click outside all close it without deleting.
export function DeleteDialog({ name, onConfirm, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!ref.current.open) ref.current.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="delete-title"
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}
      className="m-auto w-[calc(100%-2.5rem)] max-w-sm rounded-3xl bg-background-dark text-primary shadow-xl backdrop:bg-black/50"
    >
      {/* method="dialog": both buttons close the dialog, nothing is sent */}
      <form method="dialog" className="p-6">
        <h2 id="delete-title" className="break-words text-xl font-bold tracking-tight">
          Delete {name}?
        </h2>
        <p className="mt-1 text-sm text-primary/60">It disappears for everyone using this map.</p>
        <div className="mt-6 flex gap-2">
          <button className="min-h-11 flex-1 rounded-full bg-background-darker text-sm font-semibold">
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="min-h-11 flex-1 rounded-full bg-[color:var(--delete)] text-sm font-semibold text-background"
          >
            Delete
          </button>
        </div>
      </form>
    </dialog>
  );
}
