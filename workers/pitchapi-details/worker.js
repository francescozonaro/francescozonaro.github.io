import { pitchWorker } from "../pitchapi-proxy.js";

// Cloudflare Worker: proxies PitchAPI's match details for the Football Companion.
//   ?matchId=m_abc123 -> { events: [...], shots: [...], momentum: [...] }
// Events are required. Shots and momentum are missing for leagues without
// that coverage (PitchAPI answers an error), so they come back as null.
export default pitchWorker({
  param: "matchId",
  pattern: /^m_[A-Za-z0-9]{1,20}$/,
  load: async (id, get) => {
    const optional = (path) => get(path).catch(() => null);
    const [events, shots, momentum] = await Promise.all([
      get(`/matches/${id}/events`),
      optional(`/matches/${id}/shots`),
      optional(`/matches/${id}/momentum`),
    ]);
    return {
      events: events.events,
      shots: shots?.periods.flatMap((period) => period.shots) ?? null,
      momentum: momentum?.points ?? null,
    };
  },
});
