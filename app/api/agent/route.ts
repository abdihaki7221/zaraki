import { NextResponse } from "next/server";
import { runAgent } from "@/lib/agent";
import { AgentState, ChatMessage } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { messages: ChatMessage[]; state: AgentState };
    const messages = body.messages ?? [];
    const state: AgentState =
      body.state ?? { data: {}, phase: "collecting", lastAsked: null };
    const result = await runAgent(messages, state);
    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json({ error: "agent_failed" }, { status: 500 });
  }
}
