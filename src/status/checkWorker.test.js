import { afterEach, describe, expect, it, vi } from "vitest";
import { checkWorker } from "./checkWorker";

afterEach(() => vi.unstubAllGlobals());

const stubFetch = (impl) => vi.stubGlobal("fetch", vi.fn(impl));
const reply = (status, extra = {}) => async () => ({
  status,
  ok: status >= 200 && status < 300,
  ...extra,
});

describe("checkWorker", () => {
  it("counts a 200 as up", async () => {
    stubFetch(reply(200));
    expect(await checkWorker("https://w")).toMatchObject({ up: true, status: 200 });
  });

  it.each([
    [400, "the worker rejected a request that should be valid"],
    [401, "blocked"],
    [403, "blocked"],
    [404, "Cloudflare's answer for a missing worker"],
    [429, "rate limited or out of quota"],
    [500, "the worker threw"],
    [503, "unavailable"],
  ])("counts a %i as down: %s", async (status) => {
    stubFetch(reply(status));
    expect(await checkWorker("https://w")).toMatchObject({ up: false, status });
  });

  it("does not download the response body, only the status matters", async () => {
    const cancel = vi.fn();
    stubFetch(reply(200, { body: { cancel } }));
    await checkWorker("https://w");
    expect(cancel).toHaveBeenCalledOnce();
  });

  it("counts a network failure as down", async () => {
    stubFetch(async () => {
      throw new TypeError("Failed to fetch");
    });
    expect(await checkWorker("https://w")).toMatchObject({ up: false, status: null });
  });

  it("counts a timeout as down", async () => {
    stubFetch(
      (_url, { signal }) =>
        new Promise((_, reject) =>
          signal.addEventListener("abort", () =>
            reject(Object.assign(new Error("aborted"), { name: "AbortError" })),
          ),
        ),
    );
    expect(await checkWorker("https://w", 10)).toMatchObject({ up: false, status: null });
  });
});
