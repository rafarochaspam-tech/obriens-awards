// GET /api/health -> says what's set up and what isn't. Never shows key values.
module.exports = async (req, res) => {
  const env = {};
  for (const k of ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "ADMIN_KEY", "CODE_PEPPER"]) env[k] = process.env[k] ? "set" : "MISSING";
  const out = { env, keyType: null, database: null, tables: {} };
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  out.keyType = key.startsWith("sb_secret_") ? "secret key" : key.startsWith("sb_publishable_") ? "WRONG: publishable key, use the secret key" : key.startsWith("eyJ") ? "legacy JWT key" : key ? "unrecognised" : "missing";
  if ((process.env.ADMIN_KEY || "").length < 8) out.adminKey = "too short: use at least 8 characters";
  try {
    const { db } = require("./_lib");
    for (const t of ["config", "codes", "ballots"]) {
      const { error } = await db().from(t).select("*", { count: "exact", head: true });
      out.tables[t] = error ? "ERROR: " + (error.message || error.code || "unknown") : "ok";
    }
    out.database = Object.values(out.tables).every(v => v === "ok") ? "ok" : "problem";
  } catch (e) {
    out.database = "ERROR: " + String(e && e.message || e).slice(0, 200);
  }
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(out, null, 2));
};
