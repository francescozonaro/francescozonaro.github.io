import { afterEach, describe, expect, it, vi } from "vitest";
import { checkWorker } from "./checkWorker";

afterEach(() => vi.unstubAllGlobals());

const stubFetch = (impl) => vi.stubGlobal("fetch", vi.fn(impl));

describe("checkWorker", () => {
  it("counts a 200 as up", async () => {
    stubFetch(async () => ({ status: 200 }));
    expect(await checkWorker("https://w")).toMatchObject({ up: true, status: 200 });
  });

  it("counts a 400 as up: the worker answered, it just rejected the params", async () => {
    stubFetch(async () => ({ status: 400 }));
    expect(await checkWorker("https://w")).toMatchObject({ up: true, status: 400 });
  });

  it("counts a 404 as down: Cloudflare's answer for a missing worker", async () => {
    stubFetch(async () => ({ status: 404 }));
    expect(await checkWorker("https://w")).toMatchObject({ up: false, status: 404 });
  });

  it("counts a 5xx as down", async () => {
    stubFetch(async () => ({ status: 500 }));
    expect(await checkWorker("https://w")).toMatchObject({ up: false, status: 500 });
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
          signal.addEventListener("abort", () => reject(new Error("aborted"))),
        ),
    );
    expect(await checkWorker("https://w", 10)).toMatchObject({ up: false, status: null });
  });
});
