// Shared helpers for the API routes. Files starting with _ are not routes on Vercel.
const crypto = require("crypto");
const { createClient } = require("@supabase/supabase-js");

// Keep these two lists in sync with index.html.
const FRIENDS = ["Aleksa","Astrid","Georgios","Kilian","Lucía","Martin","Maya","Miro","Rafa","Sam","Tim","Yani","Yasmin"];
const AWARDS = ["main","therapist","fumble","audacity","influence","funniest","glowup","sidequest","friend"];

let client = null;
function db() {
  if (!client) {
    const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) throw new Error("SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not set");
    client = createClient(url, key, { auth: { persistSession: false } });
  }
  return client;
}

const normCode = c => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const hashCode = c => crypto.createHash("sha256").update((process.env.CODE_PEPPER || "") + ":" + normCode(c)).digest("hex");
const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O, 1/I
function newCode() {
  const b = crypto.randomBytes(8);
  let s = ""; for (let i = 0; i < 8; i++) s += ALPHA[b[i] % ALPHA.length];
  return "OB-" + s.slice(0, 4) + "-" + s.slice(4);
}

function isAdmin(req) {
  const want = process.env.ADMIN_KEY || "", got = String(req.headers["x-admin-key"] || "");
  if (want.length < 8 || got.length !== want.length) return false;
  return crypto.timingSafeEqual(Buffer.from(got), Buffer.from(want));
}

async function body(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") { try { return JSON.parse(req.body); } catch { return {}; } }
  const chunks = []; for await (const c of req) chunks.push(c);
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"); } catch { return {}; }
}
function send(res, status, data) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(data));
}
const mode = m => (m === "test" ? "test" : "real");

async function getConfig(m) {
  const { data, error } = await db().from("config").select("phase,nominees").eq("mode", m).maybeSingle();
  if (error) throw error;
  return data || { phase: "nominate", nominees: null };
}

// Round 1 points: 3 / 2 / 1. Top three per award become nominees (ties for 3rd all go through).
function nominate(ballots) {
  const out = {};
  for (const id of AWARDS) {
    const t = {};
    for (const b of ballots) (b?.[id] || []).forEach((p, i) => { if (typeof p === "string" && p && i < 3) t[p] = (t[p] || 0) + [3, 2, 1][i]; });
    const rows = Object.entries(t).sort((a, b) => b[1] - a[1]);
    const cut = rows[2]?.[1];
    out[id] = rows.filter(r => cut === undefined || r[1] >= cut).map(r => r[0]).sort((a, b) => a.localeCompare(b));
  }
  return out;
}

// Reads every ballot of one mode and round, a page at a time.
async function allPicks(m, round) {
  const out = []; let from = 0;
  for (;;) {
    const { data, error } = await db().from("ballots").select("picks").eq("mode", m).eq("round", round).range(from, from + 999);
    if (error) throw error;
    out.push(...data.map(r => r.picks)); if (data.length < 1000) break; from += 1000;
  }
  return out;
}
async function count(m, round) {
  const { count: n, error } = await db().from("ballots").select("id", { count: "exact", head: true }).eq("mode", m).eq("round", round);
  if (error) throw error; return n || 0;
}

module.exports = { FRIENDS, AWARDS, db, hashCode, newCode, isAdmin, body, send, mode, getConfig, nominate, allPicks, count };
