import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadWithRetries } from "./loadWithRetries";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const clean = (d) => d.failed.length === 0;
const answers = (...list) => {
  const fn = vi.fn();
  list.forEach((a) => fn.mockImplementationOnce(() => (a instanceof Error ? Promise.reject(a) : Promise.resolve(a))));
  return fn;
};
const start = (fetchData, extra = {}) => {
  const onData = vi.fn();
  const onError = vi.fn();
  const cancel = loadWithRetries({ fetchData, isClean: clean, onData, onError, delayMs: 10000, retries: 2, ...extra });
  return { onData, onError, cancel };
};

describe("loadWithRetries", () => {
  it("shows the first answer at once and does not ask again when it is clean", async () => {
    const fetchData = answers({ failed: [] });
    const { onData } = start(fetchData);
    await vi.advanceTimersByTimeAsync(60000);
    expect(onData).toHaveBeenCalledTimes(1);
    expect(fetchData).toHaveBeenCalledTimes(1);
  });

  it("asks again after the delay when something failed, and shows the better answer", async () => {
    const fetchData = answers({ failed: ["Serie A"] }, { failed: [] });
    const { onData } = start(fetchData);
    await vi.advanceTimersByTimeAsync(0);
    expect(onData).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(9999);
    expect(fetchData).toHaveBeenCalledTimes(1); // not before the delay
    await vi.advanceTimersByTimeAsync(1);
    expect(fetchData).toHaveBeenCalledTimes(2);
    expect(onData).toHaveBeenLastCalledWith({ failed: [] });
  });

  it("gives up after the allowed retries", async () => {
    const bad = { failed: ["Serie A"] };
    const fetchData = answers(bad, bad, bad, bad);
    start(fetchData);
    await vi.advanceTimersByTimeAsync(120000);
    expect(fetchData).toHaveBeenCalledTimes(3); // first try + 2 retries
  });

  it("keeps the first answer when a retry errors, and stops", async () => {
    const fetchData = answers({ failed: ["Serie A"] }, new Error("offline"));
    const { onData, onError } = start(fetchData);
    await vi.advanceTimersByTimeAsync(120000);
    expect(onData).toHaveBeenCalledTimes(1);
    expect(onError).not.toHaveBeenCalled();
    expect(fetchData).toHaveBeenCalledTimes(2);
  });

  it("reports an error when the first call fails", async () => {
    const { onError } = start(answers(new Error("offline")));
    await vi.advanceTimersByTimeAsync(0);
    expect(onError).toHaveBeenCalledOnce();
  });

  it("stops everything when cancelled, including a retry already scheduled", async () => {
    const fetchData = answers({ failed: ["Serie A"] }, { failed: [] });
    const { onData, cancel } = start(fetchData);
    await vi.advanceTimersByTimeAsync(0);
    cancel();
    await vi.advanceTimersByTimeAsync(60000);
    expect(fetchData).toHaveBeenCalledTimes(1);
    expect(onData).toHaveBeenCalledTimes(1);
  });
});
