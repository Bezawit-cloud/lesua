import { DEFAULT_LANGUAGE, LANGUAGES } from "../i18n/languages";
import { TOPICS, formatTime, label, promptText } from "../i18n/prompts";
import { CATEGORY_META, STATUS_NAME_KEY, digitsSpaced, groupDigits } from "./requests";

export const idleCall = () => ({
  stage: "idle",
  step: "dial",
  lang: DEFAULT_LANGUAGE,
  startedAt: null,
  seq: 0,
  topic: null,
  category: null,
  draft: null,
  input: "",
  notice: null,
  submitted: null,
  endedAt: null,
});

export function startCall(lang = DEFAULT_LANGUAGE) {
  return {
    stage: "connected",
    step: "welcome",
    lang,
    startedAt: Date.now(),
    seq: 1,
    topic: null,
    category: null,
    draft: null,
    input: "",
    notice: null,
    submitted: null,
    endedAt: null,
  };
}

export function endCall(call) {
  return { ...call, stage: "ended", endedAt: Date.now() };
}

function invalid(call) {
  return { ...call, notice: "invalid", seq: call.seq + 1 };
}

function parseTime(value) {
  if (!/^\d{4}$/.test(value)) return null;
  const hh = Number(value.slice(0, 2));
  const mm = Number(value.slice(2, 4));
  if (hh > 23 || mm > 59) return null;
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

/**
 * Handles one keypad press. Keys follow the spec: 9 goes back, 0 repeats,
 * every menu announces its own options, and a request is created only when
 * the caller presses 1 at the consent step.
 */
export function press(call, key, ctx = {}) {
  if (call.stage !== "connected") return call;

  const base = { ...call, notice: null, seq: call.seq + 1 };
  const repeat = () => base;
  const go = (step, extra = {}) => ({
    ...base,
    step,
    topic: null,
    category: null,
    draft: null,
    input: "",
    ...extra,
  });

  switch (call.step) {
    case "welcome": {
      const picked = LANGUAGES.find((l) => l.key === key);
      if (picked) return { ...base, lang: picked.code, step: "menu" };
      if (key === "0" || key === "9") return repeat();
      return invalid(call);
    }

    case "menu": {
      if (key === "1") return go("emergency");
      if (key === "2") return go("support-intro", { category: "medical", submitted: null });
      if (key === "3") return go("support-intro", { category: "legal", submitted: null });
      if (key === "4") return go("support-intro", { category: "psychological", submitted: null });
      if (key === "5") return go("progress-ref");
      if (key === "6") return go("info-menu");
      if (key === "7") return repeat();
      if (key === "9") return { ...base, step: "welcome" };
      if (key === "0") return repeat();
      return invalid(call);
    }

    case "emergency": {
      if (key === "0") return repeat();
      if (key === "9") return go("menu");
      return invalid(call);
    }

    case "info-menu": {
      const index = Number(key) - 1;
      if (/^[1-7]$/.test(key) && TOPICS[index]) return go("info-topic", { topic: TOPICS[index].key });
      if (key === "0") return repeat();
      if (key === "9") return go("menu");
      return invalid(call);
    }

    case "info-topic": {
      if (key === "0") return repeat();
      if (key === "9") return go("info-menu");
      return invalid(call);
    }

    case "support-intro": {
      const category = call.category || "medical";
      if (key === "1") return go("contact-time", { category });
      if (key === "2") return go("no-contact", { category });
      if (key === "9") return go("menu");
      if (key === "0") return repeat();
      return invalid(call);
    }

    case "contact-time": {
      const category = call.category || "medical";
      const edit = call.editing
        ? { editing: true, progressRef: call.progressRef, progressMode: call.progressMode }
        : {};
      const toMethod = (time) =>
        go("contact-method", { category, ...edit, draft: { time, timeDetail: null } });
      if (key === "1") return toMethod("morning");
      if (key === "2") return toMethod("afternoon");
      if (key === "3") return toMethod("evening");
      if (key === "4") return go("specific-time", { category, ...edit });
      if (key === "5") return toMethod("none");
      if (key === "9")
        return call.editing
          ? go("progress-status", {
              progressRef: call.progressRef,
              progressMode: call.progressMode,
            })
          : go("support-intro", { category });
      if (key === "0") return repeat();
      return invalid(call);
    }

    case "specific-time": {
      const category = call.category || "medical";
      const edit = call.editing
        ? { editing: true, progressRef: call.progressRef, progressMode: call.progressMode }
        : {};
      const back = () => go("contact-time", { category, ...edit, draft: call.draft });
      // 9 is a time digit, so it only goes back before typing starts.
      if (key === "9" && !call.input) return back();
      if (key === "*")
        return call.input ? { ...base, input: call.input.slice(0, -1) } : back();
      if (/^\d$/.test(key)) {
        if (call.input.length >= 4) return base;
        return { ...base, input: call.input + key };
      }
      if (key === "#") {
        if (call.input.length !== 4) return { ...base, notice: "invalid-time" };
        const time = parseTime(call.input);
        if (!time) return { ...base, notice: "invalid-time", input: "" };
        return go("confirm-specific", {
          category,
          ...edit,
          draft: { ...(call.draft || {}), time: "specific", timeDetail: time },
        });
      }
      return invalid(call);
    }

    case "confirm-specific": {
      const category = call.category || "medical";
      const edit = call.editing
        ? { editing: true, progressRef: call.progressRef, progressMode: call.progressMode }
        : {};
      if (key === "1") return go("contact-method", { category, ...edit, draft: call.draft });
      if (key === "2") return go("specific-time", { category, ...edit, draft: call.draft });
      if (key === "9") return go("specific-time", { category, ...edit, draft: call.draft });
      if (key === "0") return repeat();
      return invalid(call);
    }

    case "contact-method": {
      const category = call.category || "medical";
      const draft = call.draft || {};
      const edit = call.editing
        ? { editing: true, progressRef: call.progressRef, progressMode: call.progressMode }
        : {};
      const choose = (method) => {
        if (!call.editing) return go("summary", { category, draft: { ...draft, method } });
        if (!ctx.updateRequest) return invalid(call);
        ctx.updateRequest(
          call.progressRef,
          {
            preferredContactMethod: method,
            preferredContactTime: draft.time,
            preferredContactTimeDetail: draft.timeDetail || null,
            smsAllowed: method === "sms",
          },
          "Caller changed the contact preference at the progress check."
        );
        return go("progress-updated", {
          progressRef: call.progressRef,
          progressMode: call.progressMode,
          draft: { ...draft, method },
        });
      };
      if (key === "1") return choose("call");
      if (key === "2") return choose("sms");
      if (key === "3") return choose("none");
      if (key === "9") return go("contact-time", { category, ...edit, draft });
      if (key === "0") return repeat();
      return invalid(call);
    }

    case "summary": {
      const category = call.category || "medical";
      if (key === "1") return go("consent", { category, draft: call.draft });
      if (key === "9") return go("contact-method", { category, draft: call.draft });
      if (key === "0") return repeat();
      return invalid(call);
    }

    case "consent": {
      const category = call.category || "medical";
      if (key === "1") {
        if (!ctx.createRequest || !call.draft) return invalid(call);
        const request = ctx.createRequest({
          category,
          lang: call.lang,
          method: call.draft.method,
          time: call.draft.time,
          timeDetail: call.draft.timeDetail || null,
        });
        return go("submitted", {
          category,
          submitted: { code: request.referenceCode, access: request.accessCode },
          endReason: null,
        });
      }
      if (key === "2") return go("summary", { category, draft: call.draft });
      if (key === "9") return go("summary", { category, draft: call.draft });
      if (key === "0") return repeat();
      return invalid(call);
    }

    case "submitted": {
      if (key === "1" || key === "9") return go("menu", { submitted: call.submitted });
      if (key === "2")
        return {
          ...base,
          stage: "ended",
          endedAt: Date.now(),
          endReason: "submitted",
          submitted: call.submitted,
        };
      if (key === "0") return repeat();
      return invalid(call);
    }

    case "no-contact": {
      if (key === "1") return go("info-menu", { submitted: null });
      if (key === "2") return go("emergency", { submitted: null });
      if (key === "9") return go("menu", { submitted: null });
      if (key === "0") return repeat();
      return invalid(call);
    }

    case "progress-ref": {
      // 9 is a code digit, so it only goes back before typing starts; star
      // deletes digits one at a time, and on an empty field it goes back too.
      if (key === "9" && !call.input) return go("menu");
      if (/^\d$/.test(key)) {
        if (call.input.length >= 6) return base;
        return { ...base, input: call.input + key };
      }
      if (key === "*")
        return call.input
          ? { ...base, input: call.input.slice(0, -1) }
          : go("menu");
      if (key === "#") {
        if (call.input.length !== 6) return { ...base, notice: "invalid-ref" };
        return go("progress-access", { progressRef: call.input });
      }
      if (key === "0") return repeat();
      return invalid(call);
    }

    case "progress-access": {
      // Same rule as the reference code: 9 is a digit once typing starts.
      if (key === "9" && !call.input) return go("progress-ref");
      if (/^\d$/.test(key)) {
        if (call.input.length >= 4) return base;
        return { ...base, input: call.input + key };
      }
      if (key === "*")
        return call.input
          ? { ...base, input: call.input.slice(0, -1) }
          : go("progress-ref");
      if (key === "#") {
        if (call.input.length !== 4) return { ...base, notice: "invalid-access" };
        if (!ctx.verify || !ctx.verify(call.progressRef, call.input))
          return go("progress-error");
        return go("progress-mode", { progressRef: call.progressRef });
      }
      if (key === "0") return repeat();
      return invalid(call);
    }

    case "progress-error": {
      if (key === "1") return go("progress-ref");
      if (key === "9") return go("menu");
      if (key === "0") return repeat();
      return invalid(call);
    }

    case "progress-mode": {
      if (key === "1" || key === "2")
        return go("progress-status", {
          progressRef: call.progressRef,
          progressMode: key === "1" ? "discreet" : "detailed",
        });
      if (key === "9") return go("menu");
      if (key === "0") return repeat();
      return invalid(call);
    }

    case "progress-status": {
      if (key === "2") {
        const request = ctx.getRequest ? ctx.getRequest(call.progressRef) : null;
        if (!request) return go("progress-ref");
        return go("contact-time", {
          progressRef: call.progressRef,
          progressMode: call.progressMode,
          category: request.supportCategory,
          editing: true,
        });
      }
      if (key === "3")
        return go("withdraw-confirm", {
          progressRef: call.progressRef,
          progressMode: call.progressMode,
        });
      if (key === "9") return go("menu");
      if (key === "0") return repeat();
      return invalid(call);
    }

    case "progress-updated": {
      if (key === "1")
        return go("progress-status", {
          progressRef: call.progressRef,
          progressMode: call.progressMode,
        });
      if (key === "9") return go("menu");
      if (key === "0") return repeat();
      return invalid(call);
    }

    case "withdraw-confirm": {
      if (key === "1") {
        if (!ctx.withdrawRequest || !ctx.withdrawRequest(call.progressRef))
          return go("progress-ref");
        return go("withdrawn", {
          progressRef: call.progressRef,
          submitted: { code: call.progressRef },
        });
      }
      if (key === "2" || key === "9")
        return go("progress-status", {
          progressRef: call.progressRef,
          progressMode: call.progressMode,
        });
      if (key === "0") return repeat();
      return invalid(call);
    }

    case "withdrawn": {
      if (key === "1") return go("menu");
      if (key === "2")
        return {
          ...base,
          stage: "ended",
          endedAt: Date.now(),
          endReason: "withdrawn",
        };
      if (key === "0") return repeat();
      return invalid(call);
    }

    case "unavailable": {
      if (key === "1") return go("emergency");
      if (key === "6") return go("info-menu");
      if (key === "9") return go("menu");
      if (key === "0") return repeat();
      return invalid(call);
    }

    default:
      return call;
  }
}

function noticeParts(call, parts) {
  if (!call.notice) return parts;
  return [{ key: call.notice, text: promptText(call.notice, call.lang) }, ...parts];
}

function noticeText(call) {
  return call.notice ? promptText(call.notice, call.lang) : null;
}

function topicTitle(topic, lang) {
  return topic.title[lang] || topic.title.en;
}

function timeValueText(value, detail, L, lang) {
  if (value === "specific") {
    return detail ? formatTime(detail, lang) : L("specificTimeLabel");
  }
  if (value === "none") return L("noCalls");
  if (value) return L(`${value}Time`);
  return "";
}

function timeText(call, L, lang) {
  const draft = call.draft || {};
  return timeValueText(draft.time, draft.timeDetail, L, lang);
}

function requestTimeText(request, L, lang) {
  return timeValueText(
    request.preferredContactTime,
    request.preferredContactTimeDetail,
    L,
    lang
  );
}

function methodValueText(value, L) {
  if (value === "call") return L("callMethod");
  if (value === "sms") return L("smsMethod");
  if (value === "none") return L("noMethod");
  return "";
}

function methodText(call, L) {
  return methodValueText((call.draft || {}).method, L);
}

function requestMethodText(request, L) {
  return methodValueText(request.preferredContactMethod, L);
}

function summaryCard(call, L, lang) {
  const meta = CATEGORY_META[call.category] || CATEGORY_META.medical;
  return {
    title: L("requestSummary"),
    rows: [
      { label: L("categoryLabel"), value: L(meta.labelKey) },
      { label: L("contactMethodLabel"), value: methodText(call, L) },
      { label: L("contactTimeLabel"), value: timeText(call, L, lang) },
      { label: L("partnerCoordination"), value: L(meta.partnerKey) },
    ],
    note: L("noVoicemail"),
  };
}

/**
 * Everything the handset renders and plays for the current step: prompt
 * text, recorded-audio parts, keypad options, input field and cards.
 */
export function viewFor(call, ctx = {}) {
  const lang = call.lang;
  const L = (key) => label(key, lang);
  const opt = (key, labelKey) => ({ key, label: L(labelKey) });
  const category = call.category || "medical";
  const meta = CATEGORY_META[category] || CATEGORY_META.medical;

  switch (call.step) {
    case "welcome": {
      const text = promptText("welcome", lang);
      return {
        step: call.step,
        prompt: text,
        parts: noticeParts(call, [{ key: "welcome", text }]),
        noticeText: noticeText(call),
        optionsLabel: L("chooseLanguage"),
        options: LANGUAGES.map((l) => ({ key: l.key, label: l.native, lang: l.code })),
      };
    }

    case "menu": {
      const text = promptText("menu", lang);
      return {
        step: call.step,
        prompt: text,
        parts: noticeParts(call, [{ key: "menu", text }]),
        noticeText: noticeText(call),
        optionsLabel: L("mainMenu"),
        options: [
          opt("1", "emergency"),
          opt("2", "medical"),
          opt("3", "legal"),
          opt("4", "psychological"),
          opt("5", "progress"),
          opt("6", "info"),
          opt("7", "repeatMenu"),
          opt("9", "back"),
        ],
      };
    }

    case "emergency": {
      const text = promptText("emergency", lang);
      return {
        step: call.step,
        prompt: text,
        parts: noticeParts(call, [{ key: "emergency", text }]),
        noticeText: noticeText(call),
        card: {
          title: L("emergencyNumbers"),
          note: L("numbersOnly"),
          rows: [
            { number: "9 9 1", label: L("police") },
            { number: "9 0 7", label: L("ambulance") },
            { number: "7 7 1 1", label: L("gbvLine") },
            { number: "8 7 9 7", label: L("traffickingLine") },
          ],
        },
        optionsLabel: L("emergency"),
        options: [opt("0", "repeat"), opt("9", "mainMenu")],
      };
    }

    case "info-menu": {
      const text = promptText("info-menu", lang);
      return {
        step: call.step,
        prompt: text,
        parts: noticeParts(call, [{ key: "info-menu", text }]),
        noticeText: noticeText(call),
        optionsLabel: L("info"),
        options: [
          ...TOPICS.map((topic, i) => ({ key: String(i + 1), label: topicTitle(topic, lang) })),
          opt("0", "repeat"),
          opt("9", "mainMenu"),
        ],
      };
    }

    case "info-topic": {
      const topic = TOPICS.find((t) => t.key === call.topic) || TOPICS[0];
      const title = topicTitle(topic, lang);
      const body = topic.body[lang] || topic.body.en;
      const text = promptText("info-topic", lang, { title, body });
      return {
        step: call.step,
        prompt: text,
        parts: noticeParts(call, [{ key: `info-${topic.key}`, text }]),
        noticeText: noticeText(call),
        optionsLabel: title,
        options: [opt("0", "repeat"), opt("9", "infoMenu")],
      };
    }

    case "support-intro": {
      const text = promptText("support-intro", lang, {
        category: L(meta.nameKey),
        partner: L(meta.partnerKey),
      });
      return {
        step: call.step,
        prompt: text,
        parts: noticeParts(call, [{ key: `support-intro-${meta.labelKey}`, text }]),
        noticeText: noticeText(call),
        optionsLabel: L(meta.labelKey),
        options: [opt("1", "yes"), opt("2", "no"), opt("9", "mainMenu"), opt("0", "repeat")],
      };
    }

    case "contact-time": {
      const text = promptText("contact-time", lang);
      return {
        step: call.step,
        prompt: text,
        parts: noticeParts(call, [{ key: "contact-time", text }]),
        noticeText: noticeText(call),
        optionsLabel: L("contactTimeLabel"),
        options: [
          opt("1", "morningTime"),
          opt("2", "afternoonTime"),
          opt("3", "eveningTime"),
          opt("4", "specificTimeLabel"),
          opt("5", "noCalls"),
          opt("9", "back"),
        ],
      };
    }

    case "specific-time": {
      const text = promptText("specific-time", lang);
      return {
        step: call.step,
        prompt: text,
        parts: noticeParts(call, [{ key: "specific-time", text }]),
        noticeText: noticeText(call),
        input: { label: L("specificTimeLabel"), value: call.input, length: 4 },
        optionsLabel: L("contactTimeLabel"),
        options: [opt("#", "confirmTime"), opt("*", "deleteDigit"), opt("9", "back")],
      };
    }

    case "confirm-specific": {
      const text = promptText("confirm-specific", lang, {
        time: timeText(call, L, lang),
      });
      return {
        step: call.step,
        prompt: text,
        parts: noticeParts(call, [{ key: "confirm-specific", text }]),
        noticeText: noticeText(call),
        optionsLabel: L("contactTimeLabel"),
        options: [opt("1", "confirmTime"), opt("2", "changeTime"), opt("9", "back")],
      };
    }

    case "contact-method": {
      const text = promptText("contact-method", lang, { time: timeText(call, L, lang) });
      return {
        step: call.step,
        prompt: text,
        parts: noticeParts(call, [{ key: "contact-method", text }]),
        noticeText: noticeText(call),
        optionsLabel: L("contactMethodLabel"),
        options: [
          opt("1", "callMethod"),
          opt("2", "smsMethod"),
          opt("3", "noMethod"),
          opt("9", "back"),
        ],
        card: summaryCard(call, L, lang),
      };
    }

    case "summary": {
      const text = promptText("summary", lang, {
        category: L(meta.nameKey),
        method: methodText(call, L),
        time: timeText(call, L, lang),
        partner: L(meta.partnerKey),
      });
      return {
        step: call.step,
        prompt: text,
        parts: noticeParts(call, [{ key: "summary", text }]),
        noticeText: noticeText(call),
        card: summaryCard(call, L, lang),
        optionsLabel: L("requestSummary"),
        options: [opt("1", "continueLabel"), opt("9", "back"), opt("0", "repeat")],
      };
    }

    case "consent": {
      const text = promptText("consent", lang, { partner: L(meta.partnerKey) });
      return {
        step: call.step,
        prompt: text,
        parts: noticeParts(call, [{ key: "consent", text }]),
        noticeText: noticeText(call),
        card: summaryCard(call, L, lang),
        optionsLabel: L("requestSummary"),
        options: [
          opt("1", "agree"),
          opt("2", "review"),
          opt("9", "back"),
          opt("0", "repeat"),
        ],
      };
    }

    case "submitted": {
      const code = (call.submitted && call.submitted.code) || "";
      const access = (call.submitted && call.submitted.access) || "";
      const text = promptText("submitted", lang, {
        ref: digitsSpaced(code),
        pin: digitsSpaced(access),
      });
      return {
        step: call.step,
        prompt: text,
        parts: noticeParts(call, [{ key: "submitted", text }]),
        noticeText: noticeText(call),
        card: {
          title: L("requestSummary"),
          rows: [
            { label: L("referenceCode"), value: groupDigits(code) },
            { label: L("accessCode"), value: access },
          ],
          note: null,
        },
        optionsLabel: L("requestSummary"),
        options: [opt("1", "mainMenu"), opt("2", "endCall")],
      };
    }

    case "progress-ref": {
      const text = promptText("progress-ref", lang);
      return {
        step: call.step,
        prompt: text,
        parts: noticeParts(call, [{ key: "progress-ref", text }]),
        noticeText: noticeText(call),
        input: { label: L("referenceCode"), value: call.input, length: 6 },
        optionsLabel: L("progressTitle"),
        options: [opt("#", "confirmTime"), opt("*", "deleteDigit"), opt("9", "mainMenu")],
      };
    }

    case "progress-access": {
      const text = promptText("progress-access", lang);
      return {
        step: call.step,
        prompt: text,
        parts: noticeParts(call, [{ key: "progress-access", text }]),
        noticeText: noticeText(call),
        input: { label: L("accessCode"), value: call.input, length: 4 },
        optionsLabel: L("progressTitle"),
        options: [opt("#", "confirmTime"), opt("*", "deleteDigit"), opt("9", "back")],
      };
    }

    case "progress-error": {
      const text = promptText("code-error", lang);
      return {
        step: call.step,
        prompt: text,
        parts: noticeParts(call, [{ key: "code-error", text }]),
        noticeText: noticeText(call),
        optionsLabel: L("progressTitle"),
        options: [opt("1", "retry"), opt("9", "mainMenu")],
      };
    }

    case "progress-mode": {
      const text = promptText("progress-mode", lang);
      return {
        step: call.step,
        prompt: text,
        parts: noticeParts(call, [{ key: "progress-mode", text }]),
        noticeText: noticeText(call),
        optionsLabel: L("progressTitle"),
        options: [
          opt("1", "discreetUpdate"),
          opt("2", "detailedUpdate"),
          opt("9", "mainMenu"),
          opt("0", "repeat"),
        ],
      };
    }

    case "progress-status": {
      const request = ctx.getRequest ? ctx.getRequest(call.progressRef) : null;
      if (!request) {
        const text = promptText("code-error", lang);
        return {
          step: call.step,
          prompt: text,
          parts: noticeParts(call, [{ key: "code-error", text }]),
          noticeText: noticeText(call),
          optionsLabel: L("progressTitle"),
          options: [opt("1", "retry"), opt("9", "mainMenu")],
        };
      }
      const detail = call.progressMode === "detailed";
      const status = L(STATUS_NAME_KEY[request.requestStatus] || "statusReceived");
      const method = requestMethodText(request, L);
      const time = requestTimeText(request, L, lang);
      const promptKey =
        request.preferredContactMethod === "none"
          ? "progress-status-none"
          : detail
            ? "progress-status-detail"
            : "progress-status";
      const text = promptText(promptKey, lang, { status, method, time });
      const meta = CATEGORY_META[request.supportCategory] || CATEGORY_META.medical;
      return {
        step: call.step,
        prompt: text,
        parts: noticeParts(call, [{ key: promptKey, text }]),
        noticeText: noticeText(call),
        card: {
          title: L("requestSummary"),
          rows: [
            { label: L("referenceCode"), value: groupDigits(request.referenceCode) },
            { label: L("categoryLabel"), value: L(meta.labelKey) },
            ...(detail
              ? [
                  { label: L("contactMethodLabel"), value: method },
                  { label: L("contactTimeLabel"), value: time },
                ]
              : []),
          ],
          note: status,
        },
        optionsLabel: L("progressTitle"),
        options: [
          opt("2", "changeContact"),
          opt("3", "withdrawRequest"),
          opt("9", "mainMenu"),
          opt("0", "repeat"),
        ],
      };
    }

    case "progress-updated": {
      const request = ctx.getRequest ? ctx.getRequest(call.progressRef) : null;
      const method = request ? requestMethodText(request, L) : methodText(call, L);
      const time = request ? requestTimeText(request, L, lang) : timeText(call, L, lang);
      const text = promptText("progress-updated", lang, { method, time });
      return {
        step: call.step,
        prompt: text,
        parts: noticeParts(call, [{ key: "progress-updated", text }]),
        noticeText: noticeText(call),
        optionsLabel: L("progressTitle"),
        options: [opt("1", "progressTitle"), opt("9", "mainMenu"), opt("0", "repeat")],
      };
    }

    case "withdraw-confirm": {
      const text = promptText("withdraw-confirm", lang);
      return {
        step: call.step,
        prompt: text,
        parts: noticeParts(call, [{ key: "withdraw-confirm", text }]),
        noticeText: noticeText(call),
        card: {
          title: L("requestSummary"),
          rows: [{ label: L("referenceCode"), value: groupDigits(call.progressRef) }],
          note: null,
        },
        optionsLabel: L("withdrawRequest"),
        options: [
          opt("1", "withdrawRequest"),
          opt("2", "keepRequest"),
          opt("9", "back"),
          opt("0", "repeat"),
        ],
      };
    }

    case "withdrawn": {
      const text = promptText("withdrawn", lang);
      return {
        step: call.step,
        prompt: text,
        parts: noticeParts(call, [{ key: "withdrawn", text }]),
        noticeText: noticeText(call),
        card: {
          title: L("requestSummary"),
          rows: [{ label: L("referenceCode"), value: groupDigits(call.progressRef) }],
          note: L("statusCancelled"),
        },
        optionsLabel: L("mainMenu"),
        options: [opt("1", "mainMenu"), opt("2", "endCall"), opt("0", "repeat")],
      };
    }

    case "no-contact": {
      const text = promptText("no-contact", lang);
      return {
        step: call.step,
        prompt: text,
        parts: noticeParts(call, [{ key: "no-contact", text }]),
        noticeText: noticeText(call),
        optionsLabel: L("info"),
        options: [
          opt("1", "info"),
          opt("2", "emergency"),
          opt("9", "mainMenu"),
          opt("0", "repeat"),
        ],
      };
    }

    case "unavailable": {
      const text = promptText("unavailable", lang);
      return {
        step: call.step,
        prompt: text,
        parts: noticeParts(call, [{ key: "unavailable", text }]),
        noticeText: noticeText(call),
        optionsLabel: L("mainMenu"),
        options: [
          opt("1", "emergency"),
          opt("6", "info"),
          opt("9", "mainMenu"),
          opt("0", "repeat"),
        ],
      };
    }

    default:
      return {
        step: call.step,
        prompt: "",
        parts: [],
        noticeText: null,
        optionsLabel: "",
        options: [],
      };
  }
}
