// POST /api/admin {action, mode, ...} with header x-admin-key. Runs the show without ever showing a score.
const { AWARDS, db, body, send, mode, isAdmin, getConfig, nominate, allPicks, count, newCode, hashCode } = require("./_lib");
const setConfig = (m, v) => db().from("config").update(v).eq("mode", m);
module.exports = async (req, res) => {
  if (req.method !== "POST") return send(res, 405, { error: "method" });
  if (!isAdmin(req)) return send(res, 401, { error: "admin_key" });
  try {
    const b = await body(req), m = mode(b.mode), a = b.action;
    if (a === "status") {
      const cfg = await getConfig(m);
      const [nb, nf] = await Promise.all([count(m, "nominate"), count(m, "final")]);
      const preview = cfg.phase === "nominate" ? nominate(await allPicks(m, "nominate")) : cfg.nominees || {};
      let codes = null;
      if (m === "real") {
        const q = f => db().from("codes").select("code_hash", { count: "exact", head: true }).match(f || {});
        const [t, n1, n2] = await Promise.all([q(), q({ voted_nominate: true }), q({ voted_final: true })]);
        codes = { total: t.count || 0, votedNominate: n1.count || 0, votedFinal: n2.count || 0 };
      }
      return send(res, 200, { phase: cfg.phase, nominationBallots: nb, finalVotes: nf, nominees: preview, codes });
    }
    if (a === "lock") {
      const picks = await allPicks(m, "nominate");
      if (!picks.length) return send(res, 409, { error: "no_ballots" });
      await setConfig(m, { phase: "final", nominees: nominate(picks) });
      return send(res, 200, { ok: true });
    }
    if (a === "close") { await setConfig(m, { phase: "closed" }); return send(res, 200, { ok: true }); }
    if (a === "reopenFinal") { await setConfig(m, { phase: "final" }); return send(res, 200, { ok: true }); }
    if (a === "reopenNominations") { await setConfig(m, { phase: "nominate", nominees: null }); return send(res, 200, { ok: true }); }
    if (a === "codes") {
      const n = Math.max(1, Math.min(60, parseInt(b.count) || 0));
      const list = Array.from({ length: n }, newCode);
      const { error } = await db().from("codes").insert(list.map(c => ({ code_hash: hashCode(c) })));
      if (error) throw error;
      return send(res, 200, { codes: list });
    }
    if (a === "resetTest") {
      if (m !== "test") return send(res, 400, { error: "test_only" });
      await db().from("ballots").delete().eq("mode", "test");
      await setConfig("test", { phase: "nominate", nominees: null });
      return send(res, 200, { ok: true });
    }
    send(res, 400, { error: "action" });
  } catch (e) { send(res, 500, { error: "server" }); }
};
