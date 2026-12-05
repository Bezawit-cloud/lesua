export const STAFF = ["Hanna Bekele (demo admin)", "Meron Tadesse (demo admin)", "Selam Abera (demo admin)"];

export const PARTNERS = {
  medical: "Demo general hospital (demo partner)",
  legal: "Ethiopian Women Lawyers Association (demo partner)",
  psychological: "Demo counselling centre (demo partner)",
};
export const STAFF_PIN = "2468";

export const CATEGORY_META = {
  medical: {
    label: "Medical",
    labelKey: "medical",
    nameKey: "categoryMedical",
    partnerKey: "partnerMedical",
  },
  legal: {
    label: "Legal",
    labelKey: "legal",
    nameKey: "categoryLegal",
    partnerKey: "partnerLegal",
  },
  psychological: {
    label: "Psychological",
    labelKey: "psychological",
    nameKey: "categoryPsychological",
    partnerKey: "partnerPsychological",
  },
};

export const STATUS_META = {
  RECEIVED: { label: "Received", tone: "bg-ochre-soft text-ochre" },
  UNDER_REVIEW: { label: "Under review", tone: "bg-peach text-orange-deep" },
  PARTNER_CONTACTED: { label: "Partner contacted", tone: "bg-sage-soft text-sage" },
  ACCEPTED: { label: "Accepted by provider", tone: "bg-sage text-white" },
  COORDINATING: { label: "Coordinating", tone: "bg-sage-soft text-sage" },
  COMPLETED: { label: "Completed", tone: "bg-ink text-cream" },
  CANCELLED: { label: "Cancelled", tone: "bg-sand text-muted" },
};

export const STATUS_ORDER = [
  "RECEIVED",
  "UNDER_REVIEW",
  "PARTNER_CONTACTED",
  "ACCEPTED",
  "COORDINATING",
  "COMPLETED",
  "CANCELLED",
];

export const STATUS_NAME_KEY = {
  RECEIVED: "statusReceived",
  UNDER_REVIEW: "statusUnderReview",
  PARTNER_CONTACTED: "statusPartnerContacted",
  ACCEPTED: "statusAccepted",
  COORDINATING: "statusCoordinating",
  COMPLETED: "statusCompleted",
  CANCELLED: "statusCancelled",
};

export const CONTACT_TIME_LABEL = {
  morning: "Morning (6 AM–12 PM)",
  afternoon: "Afternoon (12–6 PM)",
  evening: "Evening (6–10 PM)",
  specific: "Specific time",
  none: "No calls",
};

export const CONTACT_METHOD_LABEL = {
  call: "Phone call",
  sms: "SMS",
  none: "No follow-up",
};

export const PARTNER_ACCEPTANCE_LABEL = {
  not_contacted: "No partner yet",
  contacted: "Partner contacted",
  accepted: "Partner accepted",
  declined: "Partner declined",
};

function digits(length) {
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += String(Math.floor(Math.random() * 10));
  }
  return out;
}

function uniqueCode(length, requests, field) {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const code = digits(length);
    const taken = requests.some((request) => request[field] === code);
    if (!taken && code[0] !== "0") return code;
  }
  return digits(length);
}

export function digitsSpaced(value) {
  return String(value || "").split("").join(" ");
}

export function groupDigits(value) {
  const text = String(value || "");
  return text.length > 3 ? `${text.slice(0, 3)} ${text.slice(3)}` : text;
}

export function timeAgo(iso) {
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return "";
  const minutes = Math.max(0, Math.round((Date.now() - then) / 60000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.round(hours / 24)} d ago`;
}

/**
 * Only what the caller agreed to, and only fields the admin team needs.
 * No name, no phone number and no description of what happened.
 */
export function buildRequest(draft, existing = []) {
  const now = new Date().toISOString();
  const referenceCode = uniqueCode(6, existing, "referenceCode");
  const accessCode = uniqueCode(4, existing, "accessCode");
  const category = CATEGORY_META[draft.category] || CATEGORY_META.medical;

  return {
    id: `ivr-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    referenceCode,
    accessCode,
    source: "IVR",
    supportCategory: draft.category,
    createdAt: now,
    requestStatus: "RECEIVED",
    consentGiven: true,
    consentScope: {
      shareWithPartner: true,
      partnerType: category.partnerKey,
      sharedFields: [
        "supportCategory",
        "preferredContactMethod",
        "preferredContactTime",
        "language",
      ],
      noVoicemail: true,
    },
    preferredContactMethod: draft.method,
    preferredContactTime: draft.time,
    preferredContactTimeDetail: draft.timeDetail || null,
    voicemailAllowed: false,
    smsAllowed: draft.method === "sms",
    assignedAdminId: null,
    partnerId: null,
    partnerAcceptanceStatus: "not_contacted",
    lastStatusUpdatedAt: now,
    language: draft.lang,
    history: [
      {
        status: "RECEIVED",
        at: now,
        by: "IVR",
        note: "Caller agreed at the consent step.",
      },
    ],
  };
}

function history(statuses, start, stepDays) {
  return statuses.map((status, i) => ({
    status,
    at: new Date(start + i * stepDays).toISOString(),
    by: status === "RECEIVED" ? "IVR" : STAFF[0],
    note: status === "RECEIVED" ? "Synthetic demo request." : "Synthetic demo update.",
  }));
}

export function seedRequests() {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;

  return [
    {
      id: "seed-medical",
      referenceCode: "482913",
      accessCode: "7314",
      source: "IVR",
      supportCategory: "medical",
      createdAt: new Date(now - 2 * day).toISOString(),
      requestStatus: "UNDER_REVIEW",
      consentGiven: true,
      consentScope: {
        shareWithPartner: true,
        partnerType: "partnerMedical",
        sharedFields: ["supportCategory", "preferredContactMethod", "preferredContactTime", "language"],
        noVoicemail: true,
      },
      preferredContactMethod: "call",
      preferredContactTime: "morning",
      preferredContactTimeDetail: null,
      voicemailAllowed: false,
      smsAllowed: false,
      assignedAdminId: STAFF[0],
      partnerId: null,
      partnerAcceptanceStatus: "not_contacted",
      lastStatusUpdatedAt: new Date(now - day).toISOString(),
      language: "am",
      history: history(["RECEIVED", "UNDER_REVIEW"], now - 2 * day, day),
    },
    {
      id: "seed-legal",
      referenceCode: "619407",
      accessCode: "2058",
      source: "IVR",
      supportCategory: "legal",
      createdAt: new Date(now - 5 * day).toISOString(),
      requestStatus: "ACCEPTED",
      consentGiven: true,
      consentScope: {
        shareWithPartner: true,
        partnerType: "partnerLegal",
        sharedFields: ["supportCategory", "preferredContactMethod", "preferredContactTime", "language"],
        noVoicemail: true,
      },
      preferredContactMethod: "sms",
      preferredContactTime: "specific",
      preferredContactTimeDetail: "15:30",
      voicemailAllowed: false,
      smsAllowed: true,
      assignedAdminId: STAFF[1],
      partnerId: "Ethiopian Women Lawyers Association (demo partner)",
      partnerAcceptanceStatus: "accepted",
      lastStatusUpdatedAt: new Date(now - 2 * day).toISOString(),
      language: "en",
      history: history(
        ["RECEIVED", "UNDER_REVIEW", "PARTNER_CONTACTED", "ACCEPTED"],
        now - 5 * day,
        1.5 * day
      ),
    },
    {
      id: "seed-psych",
      referenceCode: "205138",
      accessCode: "8841",
      source: "IVR",
      supportCategory: "psychological",
      createdAt: new Date(now - 9 * 60 * 60 * 1000).toISOString(),
      requestStatus: "RECEIVED",
      consentGiven: true,
      consentScope: {
        shareWithPartner: true,
        partnerType: "partnerPsychological",
        sharedFields: ["supportCategory", "preferredContactMethod", "preferredContactTime", "language"],
        noVoicemail: true,
      },
      preferredContactMethod: "none",
      preferredContactTime: "none",
      preferredContactTimeDetail: null,
      voicemailAllowed: false,
      smsAllowed: false,
      assignedAdminId: null,
      partnerId: null,
      partnerAcceptanceStatus: "not_contacted",
      lastStatusUpdatedAt: new Date(now - 9 * 60 * 60 * 1000).toISOString(),
      language: "am",
      history: history(["RECEIVED"], now - 9 * 60 * 60 * 1000, 0),
    },
  ];
}
