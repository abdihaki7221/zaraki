"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { GOOD_CONDUCT } from "@/lib/services";
import { AgentResponse, AgentState, ChatMessage, FieldKey } from "@/lib/types";

const GREETING =
  "Habari 👋 I'm Karani, your eCitizen clerk. I'll handle your Certificate of Good Conduct from start to finish.\n\nTell me in one line what you need — e.g. \"Good conduct for a new job, I'm James Mwangi, ID 29845102.\" I'll take it from there.";

const INITIAL_STATE: AgentState = { data: {}, phase: "collecting", lastAsked: null };

interface Receipt {
  reference: string;
  mpesaCode: string;
  appointmentSlot: string;
  centre: string;
  amount: number;
}

const SUGGESTIONS_START = [
  "Good conduct for a new job — James Mwangi, ID 29845102",
  "It's for a visa application",
  "Naitwa Amina Hassan, kitambulisho 31245098",
];

export default function Demo() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: "agent", content: GREETING },
  ]);
  const [state, setState] = useState<AgentState>(INITIAL_STATE);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [trackerStep, setTrackerStep] = useState(0);
  const [justCaptured, setJustCaptured] = useState<Set<FieldKey>>(new Set());
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [messages, typing, receipt]);

  function flash(keys: FieldKey[]) {
    if (!keys.length) return;
    setJustCaptured(new Set(keys));
    setTimeout(() => setJustCaptured(new Set()), 900);
  }

  async function callAgent(nextMessages: ChatMessage[], currentState: AgentState) {
    setTyping(true);
    setBusy(true);
    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: nextMessages, state: currentState }),
      });
      const data: AgentResponse = await res.json();
      setState(data.state);
      flash(data.capturedNow || []);
      await wait(650);
      setMessages((m) => [...m, { role: "agent", content: data.reply }]);
      setTyping(false);
      if (data.readyToSubmit) {
        await submit(data.state);
      }
    } catch {
      setTyping(false);
      setMessages((m) => [
        ...m,
        { role: "agent", content: "Something hiccuped on my side — say that again?" },
      ]);
    } finally {
      setBusy(false);
    }
  }

  async function send(text: string) {
    const t = text.trim();
    if (!t || busy) return;
    const nextMessages: ChatMessage[] = [...messages, { role: "user", content: t }];
    setMessages(nextMessages);
    setInput("");
    await callAgent(nextMessages, state);
  }

  async function handlePay() {
    if (busy) return;
    const nextMessages: ChatMessage[] = [
      ...messages,
      { role: "user", content: "Yes — trigger the M-Pesa prompt." },
    ];
    setMessages(nextMessages);
    setTyping(true);
    await wait(500);
    setMessages((m) => [
      ...m,
      {
        role: "agent",
        content:
          "Triggering the M-Pesa prompt now — enter your PIN. Filing with DCI the moment it clears. ⏳",
      },
    ]);
    setTyping(false);
    await submit(state);
  }

  async function submit(currentState: AgentState) {
    setBusy(true);
    try {
      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ data: currentState.data }),
      });
      const data: Receipt = await res.json();
      await wait(900);
      setReceipt(data);
      setState((s) => ({ ...s, phase: "submitted", reference: data.reference }));
      setMessages((m) => [
        ...m,
        {
          role: "agent",
          content: `Done ✓ Filed with DCI. Reference ${data.reference}. I've booked your fingerprints for ${data.appointmentSlot} at ${data.centre}, and your C24 + invoices are ready to download. You'll get an SMS when the certificate is ready.`,
        },
      ]);
      // Advance the tracker.
      setTrackerStep(3);
      setTimeout(() => setTrackerStep(4), 1300);
    } catch {
      setMessages((m) => [
        ...m,
        { role: "agent", content: "The filing didn't go through — let's retry the payment." },
      ]);
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setMessages([{ role: "agent", content: GREETING }]);
    setState(INITIAL_STATE);
    setInput("");
    setReceipt(null);
    setTrackerStep(0);
    setJustCaptured(new Set());
  }

  const filledCount = GOOD_CONDUCT.requiredOrder.filter((k) => state.data[k]).length;
  const progress = Math.round((filledCount / GOOD_CONDUCT.requiredOrder.length) * 100);
  const showChips = state.phase === "collecting" && filledCount === 0 && !receipt;

  return (
    <div className="demo-shell">
      <div className="demo-top">
        <div className="wrap">
          <Link href="/" className="brand">
            <span className="seal">K</span>
            <div>
              Karani
              <br />
              <small>Live demo · Good Conduct</small>
            </div>
          </Link>
          <button className="reset" onClick={reset}>
            ↺ Restart demo
          </button>
        </div>
      </div>

      <div className="demo-main">
        {/* ---------------- Chat ---------------- */}
        <div className="chat">
          <div className="chat-head">
            <span className="seal" style={{ width: 30, height: 30, fontSize: 15 }}>
              K
            </span>
            <div>
              <div className="who">Karani</div>
              <div className="status">
                <span className="dot" /> on the case
              </div>
            </div>
          </div>

          <div className="chat-log" ref={logRef}>
            {messages.map((m, i) => (
              <div key={i} className={`msg ${m.role}`}>
                {m.content}
              </div>
            ))}
            {typing && (
              <div className="typing">
                <span />
                <span />
                <span />
              </div>
            )}
          </div>

          {showChips && (
            <div className="chat-suggest">
              {SUGGESTIONS_START.map((s) => (
                <button key={s} className="chip" onClick={() => send(s)}>
                  {s}
                </button>
              ))}
            </div>
          )}

          <div className="chat-input">
            <input
              value={input}
              placeholder="Reply to Karani…"
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send(input)}
              disabled={busy && typing}
            />
            <button
              className="btn btn-primary"
              onClick={() => send(input)}
              disabled={!input.trim() || busy}
            >
              Send
            </button>
          </div>
        </div>

        {/* ---------------- Application document ---------------- */}
        <div className="doc">
          <div className="doc-card">
            <div className="doc-head">
              <div>
                <div className="agency">{GOOD_CONDUCT.agency}</div>
                <h3>{GOOD_CONDUCT.name}</h3>
              </div>
              <div className="form-no">
                FORM C24
                <br />
                {receipt ? receipt.reference : "DRAFT"}
              </div>
            </div>
            <div className="progress">
              <div className="bar" style={{ width: `${receipt ? 100 : progress}%` }} />
            </div>

            <div className="fields">
              {GOOD_CONDUCT.requiredOrder.map((k) => {
                const val = state.data[k];
                const filled = Boolean(val);
                const filling = justCaptured.has(k);
                return (
                  <div
                    key={k}
                    className={`field ${filled ? "filled" : ""} ${filling ? "filling" : ""}`}
                  >
                    <div className="tick">{filled ? "✓" : ""}</div>
                    <div className="body">
                      <div className="label">{GOOD_CONDUCT.labels[k]}</div>
                      <div className="value" key={val || "empty"}>
                        {val || "— awaiting —"}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Payment block */}
            {state.phase === "ready_to_pay" && !receipt && (
              <div className="pay">
                <div className="pay-head">
                  <span>Payment · M-Pesa</span>
                  <span>eCitizen</span>
                </div>
                <div className="pay-body">
                  {GOOD_CONDUCT.feeBreakdown.map((f) => (
                    <div className="pay-line" key={f.label}>
                      <span>{f.label}</span>
                      <span>KES {f.amount.toLocaleString()}</span>
                    </div>
                  ))}
                  <div className="pay-total">
                    <span>Total</span>
                    <span className="amt">KES {GOOD_CONDUCT.feeKes.toLocaleString()}</span>
                  </div>
                </div>
                <div className="pay-actions">
                  <button className="btn btn-gold" onClick={handlePay} disabled={busy}>
                    Pay KES 1,050 &amp; file with DCI →
                  </button>
                </div>
              </div>
            )}

            {/* Receipt */}
            {receipt && (
              <>
                <div className="receipt">
                  <div className="stamp">✓ FILED · DCI</div>
                  <h4>Application filed</h4>
                  <div className="r-row">
                    <span className="k">Reference</span>
                    <span className="v">{receipt.reference}</span>
                  </div>
                  <div className="r-row">
                    <span className="k">M-Pesa</span>
                    <span className="v">{receipt.mpesaCode} · KES {receipt.amount.toLocaleString()}</span>
                  </div>
                  <div className="r-row">
                    <span className="k">Fingerprints</span>
                    <span className="v">{receipt.appointmentSlot}</span>
                  </div>
                  <div className="r-row">
                    <span className="k">Centre</span>
                    <span className="v">{receipt.centre}</span>
                  </div>
                  <div className="downloads">
                    <button
                      className="btn btn-ghost"
                      onClick={() => downloadC24(state, receipt)}
                    >
                      ⬇ C24 form
                    </button>
                    <button
                      className="btn btn-ghost"
                      onClick={() => downloadInvoice(state, receipt)}
                    >
                      ⬇ Invoice ×2
                    </button>
                  </div>
                </div>

                <div className="tracker">
                  <h4>Status</h4>
                  <Stage step={0} cur={trackerStep} title="Application submitted" desc="C24 lodged on eCitizen" />
                  <Stage
                    step={1}
                    cur={trackerStep}
                    title="Payment confirmed"
                    desc={`${receipt.mpesaCode} · KES ${receipt.amount.toLocaleString()}`}
                  />
                  <Stage step={2} cur={trackerStep} title="C24 & invoices generated" desc="Ready to download above" />
                  <Stage
                    step={3}
                    cur={trackerStep}
                    title="Fingerprint appointment booked"
                    desc={`${receipt.appointmentSlot} · ${receipt.centre}`}
                  />
                  <Stage step={4} cur={trackerStep} title="DCI verification" desc="In progress — you'll be notified" />
                  <Stage step={5} cur={trackerStep} title="Certificate ready" desc="SMS to download from eCitizen" />
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Stage({
  step,
  cur,
  title,
  desc,
}: {
  step: number;
  cur: number;
  title: string;
  desc: string;
}) {
  const cls = step < cur ? "done" : step === cur ? "active" : "pending";
  return (
    <div className={`stage ${cls}`}>
      <div className="marker">{step < cur ? "✓" : ""}</div>
      <div className="st-body">
        <div className="t">{title}</div>
        <div className="d">{desc}</div>
      </div>
    </div>
  );
}

function wait(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

function triggerDownload(filename: string, html: string) {
  const blob = new Blob([html], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function downloadC24(state: AgentState, r: Receipt) {
  const d = state.data;
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>C24 - ${r.reference}</title>
<style>body{font-family:Georgia,serif;max-width:720px;margin:40px auto;color:#111}
h1{font-size:20px;border-bottom:2px solid #17663f;padding-bottom:8px}
.row{display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px dashed #ccc}
.k{color:#555}.stamp{margin-top:24px;display:inline-block;border:2px solid #17663f;color:#17663f;
padding:8px 16px;border-radius:8px;transform:rotate(-3deg);font-weight:bold}</style></head><body>
<h1>REPUBLIC OF KENYA — DIRECTORATE OF CRIMINAL INVESTIGATIONS<br>Police Clearance Certificate · Form C24</h1>
<div class="row"><span class="k">Reference</span><span>${r.reference}</span></div>
<div class="row"><span class="k">Full name</span><span>${d.fullName ?? ""}</span></div>
<div class="row"><span class="k">National ID</span><span>${d.idNumber ?? ""}</span></div>
<div class="row"><span class="k">Date of birth</span><span>${d.dateOfBirth ?? ""}</span></div>
<div class="row"><span class="k">Gender</span><span>${d.gender ?? ""}</span></div>
<div class="row"><span class="k">Phone</span><span>${d.phone ?? ""}</span></div>
<div class="row"><span class="k">Email</span><span>${d.email ?? ""}</span></div>
<div class="row"><span class="k">Purpose</span><span>${d.purpose ?? ""}</span></div>
<div class="row"><span class="k">Fingerprint centre</span><span>${r.centre}</span></div>
<div class="row"><span class="k">Appointment</span><span>${r.appointmentSlot}</span></div>
<p style="margin-top:20px;color:#555;font-size:13px">Present this C24 (printed double-sided on A4) with your original National ID at the centre above.</p>
<div class="stamp">✓ PREPARED BY KARANI</div></body></html>`;
  triggerDownload(`C24-${r.reference}.html`, html);
}

function downloadInvoice(state: AgentState, r: Receipt) {
  const d = state.data;
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Invoice - ${r.reference}</title>
<style>body{font-family:Arial,sans-serif;max-width:640px;margin:40px auto;color:#111}
h1{font-size:18px;color:#17663f}.row{display:flex;justify-content:space-between;padding:6px 0}
.total{border-top:2px solid #111;margin-top:10px;padding-top:10px;font-weight:bold;font-size:18px}</style></head><body>
<h1>eCitizen · Payment Invoice</h1>
<div class="row"><span>Reference</span><span>${r.reference}</span></div>
<div class="row"><span>Applicant</span><span>${d.fullName ?? ""}</span></div>
<div class="row"><span>M-Pesa code</span><span>${r.mpesaCode}</span></div>
<hr>
<div class="row"><span>Police clearance</span><span>KES 1,000</span></div>
<div class="row"><span>Processing fee</span><span>KES 50</span></div>
<div class="row total"><span>Total paid</span><span>KES ${r.amount.toLocaleString()}</span></div>
<p style="margin-top:16px;color:#555;font-size:13px">Print two (2) copies for the fingerprint centre.</p>
</body></html>`;
  triggerDownload(`Invoice-${r.reference}.html`, html);
}
