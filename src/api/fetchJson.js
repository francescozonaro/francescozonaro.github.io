// Runs `request(signal)` and gives up after `timeoutMs`. `signal` is the
// caller's own abort signal: aborting it cancels the request without a
// "timed out" error, so a page that moves on stays quiet.
export async function withTimeout(
  { label = "Request", signal, timeoutMs = 10000 },
  request,
) {
  const controller = new AbortController();
  signal?.addEventListener("abort", () => controller.abort(), { once: true });
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await request(controller.signal);
  } catch (err) {
    if (err.name === "AbortError" && !signal?.aborted) {
      throw new Error(`${label} request timed out after ${timeoutMs}ms`, {
        cause: err,
      });
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export function fetchJson(url, { label = "Request", signal, timeoutMs } = {}) {
  return withTimeout({ label, signal, timeoutMs }, async (requestSignal) => {
    const res = await fetch(url, { cache: "no-store", signal: requestSignal });
    if (!res.ok) {
      throw new Error(`${label} request failed: ${res.status} ${res.statusText}`);
    }
    return res.json();
  });
}
