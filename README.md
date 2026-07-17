# Karani — an AI clerk for eCitizen

**Karani** (Swahili for *clerk*) is a working prototype of an AI agent that completes
tedious eCitizen services on a citizen's behalf. The live demo automates the single
most-requested government document in Kenya: the **Certificate of Good Conduct
(Police Clearance Certificate)** issued by the DCI.

A citizen types one sentence. Karani asks only for what it can't infer, fills the
C24 form field-by-field on screen, computes the KES 1,050 fee, triggers the M-Pesa
prompt, files with DCI, books the fingerprint appointment, and hands back a reference
— all in one short chat.

---

## Why this service

- 22,500+ services live on eCitizen across 583 agencies, yet citizens still re-key the
  same data and repeat the same steps every time.
- Good Conduct is issued ~500,000 times a year and required for almost every job and visa.
- Today millions pay a cyber-café *wakala* KES 100–300 to click through the portal for
  them. Karani gives every citizen that agent — free, instant, inside the platform.

Good Conduct is the **wedge**: the same pattern (infer → fill → pay → file → track)
generalises to driving-licence renewal, birth certificates, KRA returns, BRS, and more.

---

## Architecture (one deployable unit)

```
Next.js 14 (App Router)
├── Frontend (React, /demo)      the chat + the self-filling application card + tracker
└── Backend (serverless routes)  the agent brain and the filing endpoint
    ├── POST /api/agent          conversation + field extraction + flow control
    └── POST /api/submit         simulates M-Pesa settlement + DCI filing → reference
```

Everything ships as **one Next.js app** → one Vercel deploy. The `/api/*` routes *are*
the backend (serverless functions). If you later want a standalone backend (e.g. a
Spring Boot service to match a production stack), the whole agent lives in `lib/agent.ts`
and can be lifted out unchanged — the frontend only speaks to two JSON endpoints.

### The agent has two brains

1. **Deterministic (default, no key needed).** A field-extraction + flow engine in
   `lib/agent.ts`. Understands English, Swahili and Sheng, normalises phone numbers,
   distinguishes an ID from a phone, and drives the conversation to completion.
   **This path never calls the network, so the live demo can never break.**
2. **Claude (optional upgrade).** If `ANTHROPIC_API_KEY` is set, the same endpoint
   uses a Claude model for richer language handling. **If that call fails for any
   reason, it silently falls back to the deterministic engine.**

---

## Run it locally

Requires Node 18.18+.

```bash
npm install
npm run dev          # http://localhost:3000
```

That's it — no environment variables required. Open `/` for the pitch page and
`/demo` for the live agent.

**Optional — turn on the live Claude brain:**

```bash
cp .env.example .env.local
# edit .env.local and set ANTHROPIC_API_KEY=sk-ant-...
npm run dev
```

Production build:

```bash
npm run build
npm start
```

---

## Deploy to Vercel (2 minutes)

**Option A — Git + dashboard**
1. Push this folder to a GitHub repo.
2. On vercel.com → **Add New → Project** → import the repo.
3. Framework preset auto-detects **Next.js**. No build config needed.
4. (Optional) add `ANTHROPIC_API_KEY` under **Settings → Environment Variables**.
5. **Deploy**. You get a public URL for the CEO session.

**Option B — CLI**
```bash
npm i -g vercel
vercel            # follow prompts (accept defaults)
vercel --prod     # promote to the production URL
```

Deploys fine **with or without** the API key — without it, the guaranteed
deterministic demo runs.

---

## Driving the live demo (on stage)

On `/demo`, three starter chips let you run it hands-free:

1. Tap **"Good conduct for a new job — James Mwangi, ID 29845102"**
2. `0712345678, james.mwangi@gmail.com`
3. `male, born 12/04/1994`
4. `Huduma GPO Nairobi`
5. `next Thursday`
6. `yes pay`  → watch it file and produce a reference, appointment, and downloadable C24.

Try a Swahili line too: **"Naitwa Amina Hassan, kitambulisho 31245098"** — it parses
the name and ID.

---

## The 90-second pitch

> "eCitizen already put 22,500 services online — a huge win. The next win isn't more
> services, it's removing the *work* from each one. Right now a citizen still fills the
> same forms and repeats the same steps, or pays a cyber-café to do it. Watch this:
> one sentence, and the agent fills the Good Conduct application, pays, files with DCI,
> and books the fingerprints. Good Conduct is 500,000 applications a year — it's the
> wedge. The same agent pattern generalises across the whole platform. It sits *inside*
> eCitizen, so government keeps the data, the fees, and the trust — we just remove the
> friction."

---

## Notes & disclaimers

- This is a **prototype**. `/api/submit` simulates payment and DCI filing; it does not
  touch real government systems. Fees and steps are indicative, based on public DCI /
  eCitizen guidance (Good Conduct fee KES 1,050 = KES 1,000 + KES 50).
- Not affiliated with or endorsed by the Government of Kenya.
- A production version would integrate eCitizen SSO/eKYC, the real DCI service API, and
  the Daraja (M-Pesa) API, with the agent operating as a delegated, audited actor.

## Project map

```
karani/
├── app/
│   ├── page.tsx            pitch / landing page
│   ├── demo/page.tsx       the live agent demo (chat + self-filling form + tracker)
│   ├── api/agent/route.ts  agent brain endpoint
│   ├── api/submit/route.ts filing + payment simulation endpoint
│   ├── layout.tsx, globals.css
├── lib/
│   ├── agent.ts            extraction + deterministic flow + optional Claude brain
│   ├── services.ts         Good Conduct schema + wider tedious-service catalogue
│   └── types.ts
└── README.md
```
