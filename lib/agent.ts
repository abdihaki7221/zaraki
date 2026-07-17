import { AgentResponse, AgentState, AppData, ChatMessage, FieldKey } from "./types";
import { GOOD_CONDUCT, FINGERPRINT_CENTRES } from "./services";

// ---------------------------------------------------------------------------
// Field extraction — turns free text (English / Swahili / Sheng) into fields.
// ---------------------------------------------------------------------------

const PURPOSE_MAP: [RegExp, string][] = [
  [/\b(job|employment|kazi|hiring|offer|work)\b/i, "Employment"],
  [/\b(visa|immigration|travel|abroad|relocat|ukaguzi)\b/i, "Visa / Immigration"],
  [/\b(tender|procurement|bid|director)\b/i, "Tender / Directorship"],
  [/\b(psv|matatu|driver badge|badge)\b/i, "PSV Badge"],
  [/\b(school|university|college|admission|masomo)\b/i, "Education"],
  [/\b(adopt|adoption)\b/i, "Adoption"],
];

const CENTRE_ALIASES: [RegExp, string][] = [
  [/\bgpo\b/i, "Huduma Centre GPO, Nairobi"],
  [/\bcity square\b/i, "Huduma Centre City Square, Nairobi"],
  [/\bmombasa\b/i, "Huduma Centre Mombasa"],
  [/\bkisumu\b/i, "Huduma Centre Kisumu"],
  [/\bnakuru\b/i, "Huduma Centre Nakuru"],
  [/\beldoret\b/i, "Huduma Centre Eldoret"],
  [/\b(dci|kiambu)\b/i, "DCI Headquarters, Kiambu Road"],
];

function normalisePhone(raw: string): string {
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("254")) d = d.slice(3);
  if (d.startsWith("0")) d = d.slice(1);
  if (d.length === 9 && d.startsWith("7")) return "+254" + d;
  if (d.length === 9 && d.startsWith("1")) return "+254" + d;
  return raw.trim();
}

function extractPhone(text: string): string | undefined {
  const m = text.match(/(?:\+?254|0)?\s?[17]\d{2}[\s-]?\d{3}[\s-]?\d{3}/);
  if (!m) return undefined;
  const p = normalisePhone(m[0]);
  return p.startsWith("+254") ? p : undefined;
}

function extractEmail(text: string): string | undefined {
  const m = text.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i);
  return m ? m[0].toLowerCase() : undefined;
}

function extractId(text: string, phone?: string): string | undefined {
  // Kenyan national IDs are 7–8 digits. Avoid grabbing the phone number.
  const candidates = text.match(/\b\d{7,8}\b/g);
  if (!candidates) return undefined;
  for (const c of candidates) {
    if (phone && phone.includes(c)) continue;
    return c;
  }
  return undefined;
}

function extractGender(text: string): string | undefined {
  if (/\b(female|woman|lady|mwanamke|f)\b/i.test(text.trim())) {
    if (/\bfemale|woman|lady|mwanamke\b/i.test(text) || /^\s*f\s*$/i.test(text)) return "Female";
  }
  if (/\b(male|man|mwanaume|gentleman|m)\b/i.test(text.trim())) {
    if (/\bmale|man|mwanaume|gentleman\b/i.test(text) || /^\s*m\s*$/i.test(text)) return "Male";
  }
  return undefined;
}

function extractDob(text: string): string | undefined {
  const m = text.match(/\b(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})\b/);
  if (m) {
    const [_, d, mo, y] = m;
    const year = y.length === 2 ? "19" + y : y;
    return `${d.padStart(2, "0")}/${mo.padStart(2, "0")}/${year}`;
  }
  return undefined;
}

function extractPurpose(text: string): string | undefined {
  for (const [re, val] of PURPOSE_MAP) if (re.test(text)) return val;
  return undefined;
}

function extractCentre(text: string): string | undefined {
  for (const [re, val] of CENTRE_ALIASES) if (re.test(text)) return val;
  const direct = FINGERPRINT_CENTRES.find((c) =>
    text.toLowerCase().includes(c.toLowerCase().split(",")[0].replace("Huduma Centre ", ""))
  );
  return direct;
}

function extractAppointment(text: string): string | undefined {
  const days = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
  const lower = text.toLowerCase();
  const found = days.find((d) => lower.includes(d));
  if (found) {
    const label = found[0].toUpperCase() + found.slice(1);
    if (/next/.test(lower)) return `Next ${label}`;
    return label;
  }
  if (/tomorrow|kesho/.test(lower)) return "Tomorrow";
  if (/today|leo/.test(lower)) return "Today";
  const m = text.match(/\b(\d{1,2})[\/\-.](\d{1,2})(?:[\/\-.](\d{2,4}))?\b/);
  if (m) return m[0];
  return undefined;
}

const NON_NAME = /\b(job|employment|kazi|visa|immigration|travel|tender|procurement|psv|badge|matatu|school|university|college|adopt|good|conduct|certificate|for|the|and|my|please|yes|no)\b/i;

// Explicit "my name is X" style patterns — always trustworthy.
function extractNameExplicit(text: string): string | undefined {
  const m = text.match(
    /(?:my name is|i am|i'm|this is|name[:\-]?\s*|jina langu ni|naitwa)\s+([A-Za-z][A-Za-z'’.\-]+(?:\s+[A-Za-z][A-Za-z'’.\-]+){0,3})/i
  );
  return m ? titleCase(m[1]) : undefined;
}

// Bare "James Mwangi" — only trusted when we just asked for the name.
function extractNameBare(text: string): string | undefined {
  const cleaned = text.trim();
  if (!/^[A-Za-z'’.\-\s]{3,60}$/.test(cleaned)) return undefined;
  if (NON_NAME.test(cleaned)) return undefined;
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length >= 2 && words.length <= 4) return titleCase(cleaned);
  return undefined;
}

function titleCase(s: string): string {
  return s
    .toLowerCase()
    .split(/\s+/)
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ");
}

// Extract everything present in a single user message, given what we just asked.
export function extractFields(text: string, lastAsked: FieldKey | null): AppData {
  const out: AppData = {};
  const phone = extractPhone(text);
  if (phone) out.phone = phone;
  const email = extractEmail(text);
  if (email) out.email = email;
  const id = extractId(text, phone);
  if (id) out.idNumber = id;
  const purpose = extractPurpose(text);
  if (purpose) out.purpose = purpose;
  const gender = extractGender(text);
  if (gender) out.gender = gender;
  const dob = extractDob(text);
  if (dob) out.dateOfBirth = dob;
  const centre = extractCentre(text);
  if (centre) out.fingerprintCentre = centre;

  // Appointment only when relevant (a bare date could be a DOB otherwise).
  if (lastAsked === "appointmentDate") {
    const appt = extractAppointment(text);
    if (appt) out.appointmentDate = appt;
  } else {
    const days = /(monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|kesho|today|leo)/i;
    if (days.test(text)) {
      const appt = extractAppointment(text);
      if (appt) out.appointmentDate = appt;
    }
  }

  const explicitName = extractNameExplicit(text);
  if (explicitName) {
    out.fullName = explicitName;
  } else if (lastAsked === "fullName") {
    const bare = extractNameBare(text);
    if (bare) out.fullName = bare;
  }

  return out;
}

// ---------------------------------------------------------------------------
// Conversation prompts
// ---------------------------------------------------------------------------

const ASK: Record<FieldKey, string> = {
  purpose: "What do you need the certificate for — employment, a visa, a tender, a PSV badge, or something else?",
  fullName: "What's your full name, exactly as it appears on your ID?",
  idNumber: "What's your National ID number?",
  phone: "Which phone number should I use for the M-Pesa prompt and SMS updates?",
  email: "And your email? That's where the certificate download link will land.",
  gender: "Quick one — male or female, as per your ID?",
  dateOfBirth: "Your date of birth? (DD/MM/YYYY)",
  fingerprintCentre:
    "Where's convenient for the 10-minute fingerprint capture? e.g. Huduma Centre GPO Nairobi, Huduma Centre Mombasa, or DCI HQ Kiambu Road.",
  appointmentDate: "What day works for the fingerprints — this week or next?",
};

const ACK: Partial<Record<FieldKey, (v: string) => string>> = {
  fullName: (v) => `Got it, ${v.split(" ")[0]}.`,
  idNumber: (v) => `ID ${mask(v)} ✓`,
  phone: (v) => `Noted ${v} ✓`,
  email: (v) => `${v} ✓`,
  purpose: (v) => `${v} — noted ✓`,
  fingerprintCentre: (v) => `${v} ✓`,
};

function mask(id: string): string {
  if (id.length <= 3) return id;
  return id.slice(0, 3) + "•".repeat(id.length - 3);
}

function summary(data: AppData): string {
  const L = GOOD_CONDUCT.labels;
  const rows = GOOD_CONDUCT.requiredOrder
    .map((k) => `• ${L[k]}: ${data[k]}`)
    .join("\n");
  return rows;
}

const CONFIRMED = /\b(yes|yeah|yep|sawa|ndio|ndiyo|proceed|go ahead|pay|confirm|okay|ok|sure)\b/i;

// ---------------------------------------------------------------------------
// Deterministic brain — always available, never fails.
// ---------------------------------------------------------------------------

export function runDeterministic(messages: ChatMessage[], state: AgentState): AgentResponse {
  const last = [...messages].reverse().find((m) => m.role === "user");
  const text = last?.content ?? "";

  const before = { ...state.data };
  const found = extractFields(text, state.lastAsked);
  const data: AppData = { ...state.data, ...found };
  const capturedNow = (Object.keys(found) as FieldKey[]).filter((k) => !before[k] && data[k]);

  // If we're ready to pay and the user confirms, signal submission.
  if (state.phase === "ready_to_pay") {
    if (CONFIRMED.test(text)) {
      return {
        reply:
          "Triggering the M-Pesa prompt now — check your phone and enter your PIN. I'll file everything the moment it clears. ⏳",
        state: { ...state, data, phase: "ready_to_pay" },
        capturedNow,
        readyToSubmit: true,
      };
    }
    return {
      reply:
        "Whenever you're ready, just say the word and I'll trigger the KES 1,050 M-Pesa prompt to " +
        (data.phone ?? "your phone") +
        ".",
      state: { ...state, data, phase: "ready_to_pay" },
      capturedNow,
      readyToSubmit: false,
    };
  }

  // Find the next field we still need.
  const nextMissing = GOOD_CONDUCT.requiredOrder.find((k) => !data[k]) ?? null;

  if (!nextMissing) {
    const reply =
      "That's everything I need. Here's your application:\n\n" +
      summary(data) +
      `\n\nTotal payable: KES ${GOOD_CONDUCT.feeKes.toLocaleString()} ` +
      "(KES 1,000 clearance + KES 50 processing). " +
      `Shall I trigger the M-Pesa prompt to ${data.phone}? Reply "yes" and I'll take it from here.`;
    return {
      reply,
      state: { ...state, data, phase: "ready_to_pay", lastAsked: null },
      capturedNow,
      readyToSubmit: false,
    };
  }

  // Acknowledge what we just captured, then ask for the next thing.
  const ackParts = capturedNow
    .map((k) => (ACK[k] ? ACK[k]!(data[k]!) : null))
    .filter(Boolean) as string[];
  const ack = ackParts.length ? ackParts.join("  ") + "\n\n" : "";
  const reply = ack + ASK[nextMissing];

  return {
    reply,
    state: { ...state, data, phase: "collecting", lastAsked: nextMissing },
    capturedNow,
    readyToSubmit: false,
  };
}

// ---------------------------------------------------------------------------
// Optional Claude brain — richer language handling. Falls back on any error.
// ---------------------------------------------------------------------------

export async function runAgent(messages: ChatMessage[], state: AgentState): Promise<AgentResponse> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return runDeterministic(messages, state);

  try {
    const model = process.env.KARANI_MODEL || "claude-3-5-sonnet-latest";
    const system = buildSystemPrompt(state);
    const apiMessages = messages.map((m) => ({
      role: m.role === "agent" ? "assistant" : "user",
      content: m.content,
    }));

    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({ model, max_tokens: 700, system, messages: apiMessages }),
    });
    if (!res.ok) return runDeterministic(messages, state);
    const json: any = await res.json();
    const textBlock = (json.content || []).find((b: any) => b.type === "text");
    const raw: string = textBlock?.text ?? "";
    const parsed = JSON.parse(raw.replace(/```json|```/g, "").trim());

    // Trust the model's fields but re-run extraction as a safety net.
    const last = [...messages].reverse().find((m) => m.role === "user");
    const backup = extractFields(last?.content ?? "", state.lastAsked);
    const before = { ...state.data };
    const data: AppData = { ...state.data, ...backup, ...(parsed.data || {}) };
    const capturedNow = (Object.keys(data) as FieldKey[]).filter((k) => !before[k] && data[k]);

    const phase: AgentState["phase"] =
      parsed.phase === "ready_to_pay" || parsed.phase === "submitted" ? parsed.phase : "collecting";
    const readyToSubmit = Boolean(parsed.readyToSubmit);

    return {
      reply: String(parsed.reply || "").trim() || runDeterministic(messages, state).reply,
      state: { ...state, data, phase, lastAsked: parsed.lastAsked ?? state.lastAsked },
      capturedNow,
      readyToSubmit,
    };
  } catch {
    return runDeterministic(messages, state);
  }
}

function buildSystemPrompt(state: AgentState): string {
  return `You are Karani, a warm, efficient AI clerk that completes Kenyan eCitizen services for citizens.
You are handling ONE service: the DCI Certificate of Good Conduct (Police Clearance Certificate), fee KES 1,050.

Collect these fields, asking only for what is still missing, one at a time, acknowledging what you just captured:
purpose, fullName, idNumber, phone, email, gender, dateOfBirth, fingerprintCentre, appointmentDate.
Fingerprint centres are Huduma Centres (GPO/City Square Nairobi, Mombasa, Kisumu, Nakuru, Eldoret) or DCI HQ Kiambu Road.
Understand English, Swahili and Sheng. Be concise and friendly. Never invent a citizen's data.

Current captured data: ${JSON.stringify(state.data)}

Respond with ONLY a JSON object, no prose, no markdown fences:
{
  "reply": "your next message to the citizen",
  "data": { merged field values you are confident about },
  "phase": "collecting" | "ready_to_pay",
  "lastAsked": "the field you just asked for, or null",
  "readyToSubmit": true only if all fields are captured AND the citizen has just confirmed payment
}
When all fields are captured, set phase to "ready_to_pay", summarise the application, and ask them to confirm the KES 1,050 M-Pesa payment.`;
}
