import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchJson } from "./fetchJson";

afterEach(() => vi.unstubAllGlobals());

const hangUntilAborted = (_url, { signal }) =>
  new Promise((_, reject) =>
    signal.addEventListener("abort", () =>
      reject(Object.assign(new Error("aborted"), { name: "AbortError" })),
    ),
  );

describe("fetchJson", () => {
  it("returns the parsed body and never uses the browser cache", async () => {
    const fetchMock = vi.fn(async () => ({ ok: true, json: async () => ({ a: 1 }) }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await fetchJson("https://x", { label: "Odds" })).toEqual({ a: 1 });
    expect(fetchMock.mock.calls[0][1].cache).toBe("no-store");
  });

  it("names the request and the status when the answer is not ok", async () => {
    vi.stubGlobal("fetch", async () => ({ ok: false, status: 500, statusText: "Boom" }));
    await expect(fetchJson("https://x", { label: "Odds" })).rejects.toThrow(
      "Odds request failed: 500 Boom",
    );
  });

  it("gives up with a clear message when the request hangs", async () => {
    vi.stubGlobal("fetch", hangUntilAborted);
    await expect(fetchJson("https://x", { label: "Odds", timeoutMs: 20 })).rejects.toThrow(
      "Odds request timed out after 20ms",
    );
  });

  it("stays quiet about timeouts when the caller aborted on purpose", async () => {
    vi.stubGlobal("fetch", hangUntilAborted);
    const caller = new AbortController();
    const pending = fetchJson("https://x", { label: "Odds", signal: caller.signal });
    caller.abort();
    await expect(pending).rejects.toMatchObject({ name: "AbortError" });
  });
});
