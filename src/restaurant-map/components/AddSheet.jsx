import { useState } from "react";
import { searchAddress } from "../api/placesApi";

// Step 1: search. Step 2 (once a result is picked as `draft`): check the name and save.
export function AddSheet({ draft, bounds, busy, onDraft, onSave, onCancel }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState(null);
  const [status, setStatus] = useState("");

  async function search(e) {
    e.preventDefault();
    if (!query.trim()) return;
    setStatus("Searching...");
    setResults(null);
    try {
      const found = await searchAddress(query.trim(), bounds);
      setResults(found);
      setStatus(found.length ? "" : "Not on the map. Search its street and city instead, then type its name.");
    } catch {
      setStatus("Search failed. Try again.");
    }
  }

  if (draft) {
    return (
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          onSave();
        }}
      >
        <input
          aria-label="Name"
          placeholder="Name"
          required
          pattern=".*\S.*"
          maxLength={100}
          value={draft.name}
          onChange={(e) => onDraft({ ...draft, name: e.target.value })}
          className="inputField !rounded-2xl w-full px-4 py-3 text-base"
        />
        <p className="text-xs text-primary/60">{draft.address}</p>
        <div className="flex gap-2">
          <button type="button" onClick={onCancel} className="defaultButton !rounded-full min-h-11 flex-1 text-sm">
            Cancel
          </button>
          <button
            disabled={busy}
            className="min-h-11 flex-1 rounded-full bg-primary text-sm font-semibold text-background disabled:opacity-60"
          >
            {busy ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <form onSubmit={search} className="flex gap-2">
        <input
          type="search"
          aria-label="Restaurant or address"
          placeholder="Restaurant or address"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="inputField !rounded-2xl min-w-0 flex-1 px-4 py-3 text-base"
        />
        <button className="min-h-11 rounded-full bg-primary px-5 text-sm font-semibold text-background">
          Search
        </button>
      </form>
      <p role="status" className="text-xs text-primary/60">
        {status || 'Include the city, like "Al Monastero Brescia".'}
      </p>
      {results?.length > 0 && (
        <ul className="max-h-[30dvh] divide-y divide-primary/10 overflow-y-auto">
          {results.map(({ id, name, address, lat, lng }) => (
            <li key={id}>
              <button
                onClick={() => onDraft({ name, address, lat, lng })}
                className="min-h-11 w-full py-2 text-left"
              >
                <span className="block truncate text-base font-semibold">{name}</span>
                <span className="block truncate text-xs text-primary/60">{address}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <button onClick={onCancel} className="defaultButton !rounded-full min-h-11 text-sm">
        Cancel
      </button>
    </div>
  );
}
