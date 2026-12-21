// POST /api/check {code} -> is the code real, and has it voted in each round. Says nothing about how.
const { db, body, send, hashCode } = require("./_lib");
module.exports = async (req, res) => {
  if (req.method !== "POST") return send(res, 405, { error: "method" });
  try {
    const { code } = await body(req);
    if (!code) return send(res, 400, { error: "no_code" });
    const { data, error } = await db().from("codes").select("voted_nominate,voted_final").eq("code_hash", hashCode(code)).maybeSingle();
    if (error) throw error;
    if (!data) return send(res, 200, { ok: false });
    send(res, 200, { ok: true, votedNominate: data.voted_nominate, votedFinal: data.voted_final });
  } catch (e) { send(res, 500, { error: "server" }); }
};
