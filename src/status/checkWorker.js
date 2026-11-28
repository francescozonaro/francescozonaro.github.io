// "Up" only means the worker answered, not that its data is meaningful, so a
// 4xx such as 400 (the worker rejected the params) still counts as up. Down:
// a 5xx (e.g. Cloudflare 1101), a 404 (what Cloudflare serves for a worker
// that doesn't exist or was deleted), no response, or a timeout.
export async function checkWorker(url, timeoutMs = 10000) {
  const start = performance.now();
  const elapsed = () => Math.round(performance.now() - start);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      cache: "no-store",
      signal: controller.signal,
    });
    return {
      up: res.status < 500 && res.status !== 404,
      status: res.status,
      ms: elapsed(),
    };
  } catch {
    return { up: false, status: null, ms: elapsed() };
  } finally {
    clearTimeout(timer);
  }
}
