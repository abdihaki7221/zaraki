import { NextResponse } from "next/server";
import { AppData } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function reference(): string {
  const year = new Date().getFullYear();
  const n = Math.floor(100000 + Math.random() * 899999);
  return `DCI-${year}-${n}`;
}

function nextSlot(preferred?: string): string {
  // Turn a loose preference ("Thursday", "next Monday") into a concrete slot.
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const now = new Date();
  let target = new Date(now);
  const pref = (preferred || "").toLowerCase();
  const idx = days.findIndex((d) => pref.includes(d.toLowerCase()));
  if (idx >= 0) {
    let delta = (idx - now.getDay() + 7) % 7;
    if (delta === 0 || /next/.test(pref)) delta += 7;
    target.setDate(now.getDate() + delta);
  } else if (/tomorrow|kesho/.test(pref)) {
    target.setDate(now.getDate() + 1);
  } else {
    target.setDate(now.getDate() + 2);
  }
  const times = ["09:00", "10:30", "11:15", "14:00", "15:30"];
  const time = times[Math.floor(Math.random() * times.length)];
  const label = target.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  return `${label}, ${time}`;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { data: AppData };
    const data = body.data ?? {};

    // Simulate the eCitizen/DCI filing + M-Pesa settlement latency.
    await new Promise((r) => setTimeout(r, 500));

    const ref = reference();
    const slot = nextSlot(data.appointmentDate);
    const mpesa = "SLJ" + Math.random().toString(36).slice(2, 8).toUpperCase();

    return NextResponse.json({
      reference: ref,
      mpesaCode: mpesa,
      appointmentSlot: slot,
      centre: data.fingerprintCentre ?? "Huduma Centre GPO, Nairobi",
      amount: 1050,
    });
  } catch (e) {
    return NextResponse.json({ error: "submit_failed" }, { status: 500 });
  }
}
