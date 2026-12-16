import { pitchWorker } from "../pitchapi-proxy.js";

// Cloudflare Worker: proxies PitchAPI for the Football Companion, by id prefix.
//   ?matchId=m_abc123 -> { events: [...], shots: [...], momentum: [...] }
//   ?matchId=p_abc123 -> { country: "ITA" }   a player's nationality
//   ?matchId=l_abc123 -> { country: "ITA" }   the country a league is played in
// Events are required. Shots and momentum are missing for leagues without
// that coverage (PitchAPI answers an error), so they come back as null.
// Players and leagues share this Worker so they reuse its PITCHAPI_API_KEY.
async function matchDetails(id, get) {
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
}

export default pitchWorker({
  param: "matchId", // also takes player and league ids: the live site already sends ?matchId=
  pattern: /^[mpl]_[A-Za-z0-9]{1,20}$/,
  load: async (id, get) => {
    if (id.startsWith("m_")) return matchDetails(id, get);
    const profile = await get(id.startsWith("p_") ? `/players/${id}` : `/leagues/${id}`);
    return { country: profile.country_code ?? null };
  },
});
