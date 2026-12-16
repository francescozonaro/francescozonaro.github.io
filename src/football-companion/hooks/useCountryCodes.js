import { useEffect, useRef, useState } from "react";
import { fetchCountry } from "../api/footballApi";
import { lookupAll } from "../utils/countryLookup";
import { readJsonObject } from "../../utils/storage";

const STORAGE_KEY = "football-companion:countries";

// Country codes of player ids (p_...) and league ids (l_...), as { id: code }.
// A nationality never changes, so each id is looked up once and kept in
// localStorage for good. The lookups run a few at a time (PitchAPI refuses a
// burst); an id that still fails is tried again on the next visit.
export function useCountryCodes(ids) {
  const [codes, setCodes] = useState(() => readJsonObject(STORAGE_KEY));
  const asked = useRef(new Set(Object.keys(codes)));
  const idsKey = [...new Set(ids)].sort().join(",");

  useEffect(() => {
    const todo = idsKey.split(",").filter((id) => id && !asked.current.has(id));
    todo.forEach((id) => asked.current.add(id));
    lookupAll(todo, fetchCountry, (id, code) => setCodes((prev) => ({ ...prev, [id]: code }))).then(
      (failed) => failed.forEach((id) => asked.current.delete(id)),
    );
  }, [idsKey]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(codes));
    } catch {
      // Best-effort cache.
    }
  }, [codes]);

  return codes;
}
