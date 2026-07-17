import Link from "next/link";
import { TEDIOUS_SERVICES } from "@/lib/services";

export default function Home() {
  return (
    <>
      <header className="topbar">
        <div className="wrap">
          <div className="brand">
            <span className="seal">K</span>
            <div>
              Karani
              <br />
              <small>AI clerk · eCitizen</small>
            </div>
          </div>
          <Link href="/demo" className="btn btn-primary">
            Try the live demo →
          </Link>
        </div>
      </header>

      <section className="hero">
        <div className="wrap hero-grid">
          <div>
            <span className="eyebrow">A concept for eCitizen</span>
            <h1>
              Let <span className="accent">Karani</span> do the
              <br />
              government paperwork.
            </h1>
            <p className="lead">
              22,500 services are on eCitizen — but a citizen still fills the same
              forms, re-keys the same ID, and clicks through the same steps every
              time. Karani is an AI clerk that completes a service end-to-end from a
              single sentence.
            </p>
            <div className="hero-cta">
              <Link href="/demo" className="btn btn-primary">
                Watch Karani file a Good Conduct →
              </Link>
              <a href="#how" className="btn btn-ghost">
                How it works
              </a>
            </div>
            <p className="wakala-note">
              Today, millions pay a cyber-café <em>wakala</em> KES 100–300 to click
              through eCitizen for them. Karani gives every citizen that agent — free,
              instant, and inside the platform.
            </p>
          </div>

          <div className="chit" aria-hidden="true">
            <div className="chit-head">
              <span className="t">Certificate of Good Conduct</span>
              <span className="tag">DCI · C24</span>
            </div>
            <div className="chit-body">
              <div className="chit-row">
                <span className="k">Applicant</span>
                <span className="v">James Mwangi</span>
              </div>
              <div className="chit-row">
                <span className="k">ID No.</span>
                <span className="v">298•••••</span>
              </div>
              <div className="chit-row">
                <span className="k">Purpose</span>
                <span className="v">Employment</span>
              </div>
              <div className="chit-row">
                <span className="k">Fingerprints</span>
                <span className="v">Huduma GPO · Thu 10:30</span>
              </div>
              <div className="chit-row">
                <span className="k">Fee</span>
                <span className="v">KES 1,050</span>
              </div>
              <div className="chit-stamp">✓ FILED BY KARANI · 41s</div>
            </div>
          </div>
        </div>
      </section>

      <div className="stats">
        <div className="wrap">
          <div className="stat">
            <div className="n">22,500+</div>
            <div className="l">services on eCitizen, across 583 agencies</div>
          </div>
          <div className="stat">
            <div className="n">~500k</div>
            <div className="l">Good Conduct certificates issued every year</div>
          </div>
          <div className="stat">
            <div className="n">13.7M</div>
            <div className="l">Kenyans registered on the platform</div>
          </div>
          <div className="stat">
            <div className="n">1 sentence</div>
            <div className="l">what a citizen gives Karani to get it done</div>
          </div>
        </div>
      </div>

      <section className="section" id="how">
        <div className="wrap">
          <span className="eyebrow">The redundancy problem</span>
          <h2>The same steps, re-done by every citizen, every time.</h2>
          <p className="sub">
            Take the most-requested document in the country. The data barely changes
            year to year — yet the citizen does all the work manually.
          </p>

          <div className="ba">
            <div className="ba-card old">
              <h3>Today · Certificate of Good Conduct</h3>
              <div className="ba-step">
                <span className="num">01</span> Create / log into eCitizen &amp; find DCI
              </div>
              <div className="ba-step">
                <span className="num">02</span> Re-type name, ID, DOB, contacts, purpose
              </div>
              <div className="ba-step">
                <span className="num">03</span> Choose a fingerprint centre from a list
              </div>
              <div className="ba-step">
                <span className="num">04</span> Pay KES 1,050, then find the receipt
              </div>
              <div className="ba-step">
                <span className="num">05</span> Print 2 invoices + a double-sided C24
              </div>
              <div className="ba-step">
                <span className="num">06</span> Track status by logging back in, repeatedly
              </div>
            </div>

            <div className="ba-arrow">→</div>

            <div className="ba-card new">
              <h3>With Karani</h3>
              <p className="ba-big">
                “Good conduct for a new job — I'm James Mwangi, ID 29845xxx.”
              </p>
              <p style={{ color: "var(--slate)", marginTop: "14px", fontSize: "14.5px" }}>
                Karani asks only for what it can't infer, fills the C24, computes the
                fee, triggers the M-Pesa prompt, files with DCI, books the fingerprint
                slot, and hands back a reference — in one short chat.
              </p>
              <div className="chit-stamp" style={{ marginTop: "18px" }}>
                6 steps → 1 request
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <span className="eyebrow">Where it scales</span>
          <h2>Every repetitive, form-heavy service is an agent waiting to happen.</h2>
          <p className="sub">
            Good Conduct is the wedge. The same pattern — infer, fill, pay, file,
            track — generalises across the platform's most tedious services.
          </p>
          <div className="svc-grid">
            {TEDIOUS_SERVICES.map((s) => (
              <div className="svc" key={s.title}>
                {s.live && <span className="badge">Live demo</span>}
                <div className="agency">{s.agency}</div>
                <h4>{s.title}</h4>
                <p>{s.pain}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="cta-band">
            <div>
              <h2>See Karani file a real service, live.</h2>
              <p>
                A working prototype of the Certificate of Good Conduct flow. Type like a
                citizen would — English, Swahili, or Sheng — and watch the application
                fill itself.
              </p>
            </div>
            <Link href="/demo" className="btn btn-gold">
              Open the live demo →
            </Link>
          </div>
        </div>
      </section>

      <footer className="footer">
        <div className="wrap">
          Karani — prototype concept · Not affiliated with the Government of Kenya ·
          Fees &amp; steps are indicative and based on public DCI / eCitizen guidance.
        </div>
      </footer>
    </>
  );
}
