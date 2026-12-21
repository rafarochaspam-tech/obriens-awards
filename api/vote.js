// POST /api/vote {mode, round, code, picks}. The code is checked and spent, but never saved with the ballot.
const { FRIENDS, AWARDS, db, body, send, mode, getConfig, hashCode } = require("./_lib");
module.exports = async (req, res) => {
  if (req.method !== "POST") return send(res, 405, { error: "method" });
  try {
    const b = await body(req), m = mode(b.mode), round = b.round === "final" ? "final" : "nominate";
    if (m === "real" && !b.code) return send(res, 400, { error: "no_code" });
    const cfg = await getConfig(m);
    if (cfg.phase !== round) return send(res, 409, { error: "closed" });
    const clean = {}, src = b.picks && typeof b.picks === "object" ? b.picks : {};
    for (const id of AWARDS) {
      if (round === "nominate") {
        const arr = Array.isArray(src[id]) ? src[id].slice(0, 3) : [];
        const seen = new Set();
        clean[id] = [0, 1, 2].map(i => { const v = arr[i]; if (typeof v === "string" && FRIENDS.includes(v) && !seen.has(v)) { seen.add(v); return v; } return null; });
      } else {
        const v = src[id], noms = cfg.nominees?.[id] || [];
        if (typeof v === "string" && noms.includes(v)) clean[id] = v;
      }
    }
    const { data, error } = await db().rpc("cast_vote", { p_mode: m, p_round: round, p_code_hash: m === "real" ? hashCode(b.code) : "", p_picks: clean });
    if (error) throw error;
    if (data === "ok") return send(res, 200, { ok: true });
    send(res, data === "bad_code" ? 403 : 409, { error: data });
  } catch (e) { send(res, 500, { error: "server" }); }
};
