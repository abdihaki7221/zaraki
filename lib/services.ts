import { FieldKey } from "./types";

// The service we automate end-to-end in the demo.
export const GOOD_CONDUCT = {
  id: "police-clearance",
  agency: "Directorate of Criminal Investigations (DCI)",
  name: "Certificate of Good Conduct",
  subtitle: "Police Clearance Certificate",
  feeKes: 1050,
  feeBreakdown: [
    { label: "Police clearance", amount: 1000 },
    { label: "Processing fee", amount: 50 },
  ],
  // Fixed capture order. Karani asks only for what it can't infer.
  requiredOrder: [
    "purpose",
    "fullName",
    "idNumber",
    "phone",
    "email",
    "gender",
    "dateOfBirth",
    "fingerprintCentre",
    "appointmentDate",
  ] as FieldKey[],
  labels: {
    fullName: "Full name",
    idNumber: "National ID",
    phone: "Phone",
    email: "Email",
    gender: "Gender",
    dateOfBirth: "Date of birth",
    purpose: "Purpose",
    fingerprintCentre: "Fingerprint centre",
    appointmentDate: "Appointment",
  } as Record<FieldKey, string>,
};

export const FINGERPRINT_CENTRES = [
  "Huduma Centre GPO, Nairobi",
  "Huduma Centre City Square, Nairobi",
  "Huduma Centre Mombasa",
  "Huduma Centre Kisumu",
  "Huduma Centre Nakuru",
  "Huduma Centre Eldoret",
  "DCI Headquarters, Kiambu Road",
];

// Wider list of redundant / tedious eCitizen services ripe for an agent.
// Used on the pitch landing page.
export const TEDIOUS_SERVICES = [
  {
    title: "Certificate of Good Conduct",
    agency: "DCI",
    pain: "Same personal details re-keyed every year, C24 + invoice printing, manual centre selection.",
    live: true,
  },
  {
    title: "Driving licence renewal",
    agency: "NTSA",
    pain: "Log in, hunt through TIMS, pick duration, pay, download — every 1–3 years, identical each time.",
    live: false,
  },
  {
    title: "Birth certificate",
    agency: "Civil Registration",
    pain: "Parents re-enter the same family data already held by government across separate portals.",
    live: false,
  },
  {
    title: "KRA PIN & returns",
    agency: "KRA",
    pain: "Nil returns and PIN retrieval are pure repetition an agent can file in seconds.",
    live: false,
  },
  {
    title: "Business name search & registration",
    agency: "BRS",
    pain: "Multiple name searches, form re-entry, and status polling across days.",
    live: false,
  },
  {
    title: "Land search",
    agency: "Ardhisasa",
    pain: "Title lookups repeated by brokers and buyers with the same parcel details.",
    live: false,
  },
];
