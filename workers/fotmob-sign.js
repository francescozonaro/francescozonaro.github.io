// FotMob rejects API calls without a signed `x-mas` header (401, "x-mas-rejected").
// Their web app builds it as base64({body, signature}) where signature is the
// upper-case MD5 of JSON(body) + a fixed secret, and `url` must be the exact
// path+query being requested. `foo`, `buildTime` and the secret come from their
// web bundle (_next/static/chunks/pages/_app-*.js, search "x-mas").
// shortcut: these values are pinned to one FotMob build; if calls 401 again,
// copy the new ones from that file.
import { createHash } from "node:crypto";

const BUILD = "production:66e53892bcbf0e219c73b9d2fc3055bd94578da8";
const BUILD_TIME = "1796041337414";
const SECRET = "3a608811d55c0fbb5b5c6e4f327660e63065581579558922c41a146ac77f2c0d";

export function signFotmob(pathAndQuery) {
  const body = { url: pathAndQuery, code: Date.now(), foo: BUILD, buildTime: BUILD_TIME };
  const signature = createHash("md5").update(JSON.stringify(body) + SECRET).digest("hex").toUpperCase();
  return btoa(JSON.stringify({ body, signature }));
}
