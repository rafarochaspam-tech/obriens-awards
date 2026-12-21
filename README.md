# The O'Briens Awards (self-hosted)

Anonymous two-round voting with a live envelope ceremony, on your own domain.

- **Round 1 (nominations):** everyone ranks their top 3 for each of the 9 awards. 1st = 3 pts, 2nd = 2, 3rd = 1. The top 3 per award become the nominees.
- **Round 2 (final vote):** one pick per award among the nominees.
- **Ceremony:** the envelopes are opened live. Votes are counted only when you tap **Open the envelope**, so nobody (you included) knows the winners before that.

Each friend gets a **personal code**, which works once per round. Codes are stored scrambled and are never saved with a ballot, so votes stay anonymous.

| Address | Who | What |
| --- | --- | --- |
| `yoursite.com` | Everyone | The ballot for the current round |
| `yoursite.com/#host` | You (admin key) | Make codes, lock nominees, close voting. Never shows scores. |
| `yoursite.com/#ceremony` | You (admin key) | The live envelope ceremony |
| `yoursite.com/#test-host` | You | Full dress rehearsal with a separate test ballot box. No codes needed. |
| `yoursite.com/#sim` | Anyone | Fake voters, to see how points and ties play out. Nothing is saved. |

---

## Setup (about 20 minutes)

### 1. Supabase: the ballot box

1. Go to [supabase.com](https://supabase.com), sign up, and click **New project**. Pick a region close to you (for example Frankfurt) and any database password.
2. When it's ready, open **SQL Editor** → **New query**, paste everything in `supabase/schema.sql`, and click **Run**. It should say "Success".
3. Open **Project Settings** → **API** (or **API Keys**) and copy two things:
   - the **Project URL** (`https://xxxx.supabase.co`)
   - the **service_role** key (on newer projects it's called the **secret** key, starting `sb_secret_`).

   Keep the service_role key secret: it goes into Vercel only, never into the page.

### 2. GitHub: put the code online

1. Create a new **private** repository on [github.com](https://github.com).
2. Click **uploading an existing file** and drag in everything from this folder (`index.html`, `package.json`, the `api` and `supabase` folders, and this README). Commit.

### 3. Vercel: the website

1. Go to [vercel.com](https://vercel.com), sign in with GitHub, and click **Add New…** → **Project** → import your repository.
2. **Framework Preset:** Other. Leave the build settings empty.
3. Open **Environment Variables** and add these four (see `.env.example`):

   | Name | Value |
   | --- | --- |
   | `SUPABASE_URL` | your Project URL |
   | `SUPABASE_SERVICE_ROLE_KEY` | your service_role / secret key |
   | `ADMIN_KEY` | a long password of your own, for `#host` and `#ceremony` |
   | `CODE_PEPPER` | any long random text (just mash the keyboard) |

4. Click **Deploy**. You'll get an address like `obriens-awards.vercel.app`. Open it: you should see the code screen.

### 4. Your domain

1. In Vercel: your project → **Settings** → **Domains** → add, for example, `awards.yourdomain.com`.
2. Vercel shows the DNS record to add (usually a **CNAME** pointing to `cname.vercel-dns.com`). Add it at your domain registrar.
3. Wait a few minutes. Vercel adds HTTPS automatically.

---

## Running the awards

1. **Rehearse:** open `#test-host`, vote a few times on the test ballot, lock the nominees, do the final round, close it and open some envelopes. Then tap **Wipe all test votes**.
2. **Make codes:** open `#host`, enter your admin key, set "How many" to 13, and tap **Make codes**. **Copy them straight away**: they're shown only once. Send each friend their own code in a private message. If you need more later, make more.
3. **Send the link** to the group. Everyone enters their code, then votes.
4. **When everyone's voted:** in `#host`, tap **Lock nominees and open the final vote**. Tell everyone to open the same link again. Their code works once more for the final.
5. **Before the ceremony:** tap **Close the final vote**.
6. **Ceremony night:** open `#ceremony` on the TV or laptop (on a device where you've entered the admin key in `#host`). Tap through, and open each envelope live.

## Staying blind

You own the Supabase project, so the raw ballots are technically visible in the **Table Editor** (`ballots` table). The site never shows them, so staying blind is on the honour system: don't open that table until after the ceremony.

## Handy fixes

**Start the real vote over from scratch** (SQL Editor). This deletes all real votes and makes every code usable again:

```sql
delete from ballots where mode = 'real';
update codes set voted_nominate = false, voted_final = false;
update config set phase = 'nominate', nominees = null where mode = 'real';
```

**Delete all codes** (for example to make a fresh set): `delete from codes;`

**Change the friends or awards:** edit `FRIENDS` and `ALL_CATS` in `index.html` **and** `FRIENDS` and `AWARDS` in `api/_lib.js`, so both match. Then commit, and Vercel redeploys by itself.

**Lost a friend's code?** Codes can't be looked up (only a scrambled version is stored). Make a new one for them in `#host`. Their old one still works if they find it, so they could vote twice in theory; if that worries you, give everyone fresh codes before round 1 starts.
