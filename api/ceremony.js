// POST /api/ceremony {mode, award} with header x-admin-key. Opens ONE envelope, only once voting is closed.
const { AWARDS, body, send, mode, isAdmin, getConfig, allPicks } = require("./_lib");
module.exports = async (req, res) => {
  if (req.method !== "POST") return send(res, 405, { error: "method" });
  if (!isAdmin(req)) return send(res, 401, { error: "admin_key" });
  try {
    const b = await body(req), m = mode(b.mode), id = b.award;
    if (!AWARDS.includes(id)) return send(res, 400, { error: "award" });
    const cfg = await getConfig(m);
    if (cfg.phase !== "closed") return send(res, 409, { error: "not_closed" });
    const noms = cfg.nominees?.[id] || [], t = Object.fromEntries(noms.map(n => [n, 0]));
    for (const p of await allPicks(m, "final")) { const v = p?.[id]; if (typeof v === "string" && Object.hasOwn(t, v)) t[v]++; }
    send(res, 200, { nominees: noms, votes: t });
  } catch (e) { send(res, 500, { error: "server" }); }
};
