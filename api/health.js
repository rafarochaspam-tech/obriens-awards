// GET /api/health -> says what's set up and what isn't. Never shows secret values.
module.exports = async (req, res) => {
  const env = {};
  for (const k of ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "ADMIN_KEY", "CODE_PEPPER"]) env[k] = process.env[k] ? "set" : "MISSING";
  const url = String(process.env.SUPABASE_URL || ""), key = String(process.env.SUPABASE_SERVICE_ROLE_KEY || "");
  const out = { env };
  // The project URL isn't secret, so show it in full to catch typos.
  out.supabaseUrl = JSON.stringify(url);
  out.urlLooksRight = /^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(url) ? "yes" : "NO: should be exactly https://<project-id>.supabase.co, no slash or spaces at the end";
  out.keyType = key.startsWith("sb_secret_") ? "secret key" : key.startsWith("sb_publishable_") ? "WRONG: publishable key, use the secret key" : key.startsWith("eyJ") ? "legacy JWT key" : key ? "unrecognised" : "missing";
  out.keyLength = key.length;
  out.keyHasSpaces = /\s/.test(key) ? "YES: remove spaces or line breaks" : "no";
  // Ask Supabase directly, so we see its real answer.
  try {
    const r = await fetch(url.replace(/\/+$/, "") + "/rest/v1/config?select=mode&limit=1", { headers: { apikey: key.trim(), Authorization: "Bearer " + key.trim() } });
    const text = await r.text();
    out.supabaseAnswer = { status: r.status, body: text.slice(0, 300) };
  } catch (e) {
    out.supabaseAnswer = "COULD NOT CONNECT: " + String(e && e.message || e).slice(0, 200);
  }
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(out, null, 2));
};
