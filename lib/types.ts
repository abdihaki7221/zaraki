export type FieldKey =
  | "fullName"
  | "idNumber"
  | "phone"
  | "email"
  | "gender"
  | "dateOfBirth"
  | "purpose"
  | "fingerprintCentre"
  | "appointmentDate";

export type Phase = "collecting" | "ready_to_pay" | "submitted";

export type AppData = Partial<Record<FieldKey, string>>;

export interface AgentState {
  data: AppData;
  phase: Phase;
  lastAsked: FieldKey | null;
  reference?: string;
  appointmentSlot?: string;
}

export interface ChatMessage {
  role: "user" | "agent";
  content: string;
}

export interface AgentResponse {
  reply: string;
  state: AgentState;
  capturedNow: FieldKey[];
  readyToSubmit: boolean;
}
