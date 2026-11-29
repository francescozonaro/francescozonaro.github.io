// Reads a JSON object from localStorage. Anything else (nothing stored, corrupt
// text, an array, storage blocked in private mode) gives an empty object.
export function readJsonObject(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed
      : {};
  } catch {
    return {};
  }
}
