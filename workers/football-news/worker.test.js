import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "./worker";

afterEach(() => vi.unstubAllGlobals());

const env = { GUARDIAN_API_KEY: "secret-key" };
const item = (n) => ({
  id: `football/${n}`,
  webTitle: `Story ${n}`,
  webUrl: `https://www.theguardian.com/football/${n}`,
  webPublicationDate: "2026-12-05T10:00:00Z",
  fields: {
    trailText: `Trail ${n}`,
    thumbnail: `https://i.guim.co.uk/${n}.jpg`,
  },
});
const answer = (response) => () =>
  Promise.resolve({ ok: true, json: async () => ({ response }) });
const call = (init) =>
  worker.fetch(new Request("https://w.example/", init), env);

describe("football-news worker", () => {
  it("answers CORS preflight without calling the Guardian", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const res = await call({ method: "OPTIONS" });
    expect(res.status).toBe(200);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("answers 500 when the API key secret is missing", async () => {
    const res = await worker.fetch(new Request("https://w.example/"), {});
    expect(res.status).toBe(500);
  });

  it("asks only for comment and analysis articles, cached 10 minutes", async () => {
    const fetchMock = vi.fn(answer({ editorsPicks: [], results: [] }));
    vi.stubGlobal("fetch", fetchMock);
    const res = await call();
    const url = decodeURIComponent(fetchMock.mock.calls[0][0]);
    expect(url).toContain("api-key=secret-key");
    expect(url).toContain("tag=tone/comment|tone/analysis");
    expect(url).toContain("show-editors-picks=true");
    expect(res.headers.get("Cache-Control")).toBe("public, max-age=600");
  });

  it("lists the editors' picks first, then the rest, without duplicates", async () => {
    vi.stubGlobal(
      "fetch",
      answer({ editorsPicks: [item(2)], results: [item(1), item(2)] }),
    );
    const stories = await (await call()).json();
    expect(stories.map((s) => s.title)).toEqual(["Story 2", "Story 1"]);
    expect(stories[0]).toEqual({
      id: "football/2",
      title: "Story 2",
      url: "https://www.theguardian.com/football/2",
      trail: "Trail 2",
      image: "https://i.guim.co.uk/2.jpg",
      date: "2026-12-05T10:00:00Z",
    });
  });

  it("passes the Guardian's error status through, uncached, without leaking the key", async () => {
    vi.stubGlobal("fetch", () => Promise.resolve({ ok: false, status: 403 }));
    const res = await call();
    expect(res.status).toBe(403);
    expect(JSON.stringify(await res.json())).not.toContain("secret-key");
    expect(res.headers.get("Cache-Control")).toBeNull();
  });

  it("answers 500 without the key when the request fails", async () => {
    vi.stubGlobal("fetch", () =>
      Promise.reject(new Error("failed https://x?api-key=secret-key")),
    );
    const res = await call();
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain("secret-key");
  });
});
