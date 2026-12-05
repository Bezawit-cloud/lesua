import { useMemo, useState } from "react";
import { Pill, SectionLabel, Stat, cx } from "../ui";
import { ClipboardList, Lock, ShieldCheck } from "../icons";
import {
  CATEGORY_META,
  CONTACT_METHOD_LABEL,
  CONTACT_TIME_LABEL,
  PARTNERS,
  PARTNER_ACCEPTANCE_LABEL,
  STAFF,
  STAFF_PIN,
  STATUS_META,
  STATUS_ORDER,
  timeAgo,
} from "../core/requests";

function contactText(request) {
  const method = CONTACT_METHOD_LABEL[request.preferredContactMethod] || "No follow-up";
  const time =
    request.preferredContactTime === "specific"
      ? request.preferredContactTimeDetail || "Specific time"
      : CONTACT_TIME_LABEL[request.preferredContactTime] || "No calls";
  return `${method} · ${time}`;
}

function statusLabel(status) {
  return (STATUS_META[status] || STATUS_META.RECEIVED).label;
}

function PinGate({ onUnlock }) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);

  const submit = (event) => {
    event.preventDefault();
    if (pin === STAFF_PIN) {
      onUnlock();
      return;
    }
    setError(true);
    setPin("");
  };

  return (
    <div className="rounded-[26px] border border-line bg-white p-5 shadow-[0_24px_48px_-38px_rgba(80,50,30,0.65)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-[19px] leading-tight text-ink">Staff sign in</h2>
          <p className="mt-1 text-[11.5px] leading-snug text-muted">
            The request queue is for trained Lesua staff only.
          </p>
        </div>
        <Pill tone="ink" icon={<Lock size={11} />}>
          Staff only
        </Pill>
      </div>

      <form onSubmit={submit} className="mt-4">
        <label
          htmlFor="staff-pin"
          className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted"
        >
          Staff PIN
        </label>
        <input
          id="staff-pin"
          type="password"
          inputMode="numeric"
          autoComplete="off"
          maxLength={4}
          value={pin}
          onChange={(event) => {
            setPin(event.target.value.replace(/\D/g, ""));
            setError(false);
          }}
          placeholder="••••"
          className={cx(
            "tnum mt-1.5 w-full rounded-xl border bg-cream/60 px-3 py-2.5 text-[15px] font-semibold tracking-[0.3em] text-ink outline-none",
            error ? "border-berry" : "border-line focus:border-ink/40"
          )}
        />
        {error && (
          <p className="mt-1.5 text-[10.5px] font-semibold text-berry">
            That staff PIN is not correct.
          </p>
        )}
        <button
          type="submit"
          className="mt-3 w-full rounded-2xl bg-ink px-4 py-3 text-[12.5px] font-semibold text-cream transition active:scale-[0.99]"
        >
          Unlock dashboard
        </button>
        <p className="mt-2 text-center text-[10px] text-muted/80">
          Demo build · staff PIN {STAFF_PIN}
        </p>
      </form>

      <div className="mt-3.5 flex items-start gap-2.5 rounded-2xl border border-sage/20 bg-sage-soft/70 p-3.5">
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-sage">
          <ShieldCheck size={14} />
        </span>
        <p className="text-[10.5px] leading-relaxed text-ink/70">
          Staff see only what is needed to coordinate support: no name, phone number or account of
          what happened is ever collected through the IVR.
        </p>
      </div>
    </div>
  );
}

function DetailRow({ label, value, tone }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-line/70 py-1.5 last:border-0">
      <span className="text-[10.5px] font-medium leading-snug text-muted">{label}</span>
      <span className={cx("shrink-0 text-right text-[11.5px] font-semibold leading-snug", tone || "text-ink")}>
        {value}
      </span>
    </div>
  );
}

function RequestDetail({ request, actions, actor, setActor, onClose, note, setNote }) {
  const meta = CATEGORY_META[request.supportCategory] || CATEGORY_META.medical;
  const status = STATUS_META[request.requestStatus] || STATUS_META.RECEIVED;
  const contact = contactText(request);
  const acceptance = PARTNER_ACCEPTANCE_LABEL[request.partnerAcceptanceStatus] || "No partner yet";
  const withdrawn = request.requestStatus === "CANCELLED";
  const nextStatuses = STATUS_ORDER.filter(
    (value) => value !== request.requestStatus && value !== "CANCELLED"
  );
  const history = useMemo(() => [...request.history].reverse(), [request.history]);

  const update = (patch, message) =>
    actions.updateRequest(request.referenceCode, patch, message, actor);

  const logPartner = () => {
    const partnerId = PARTNERS[request.supportCategory] || PARTNERS.medical;
    const early = ["RECEIVED", "UNDER_REVIEW"].includes(request.requestStatus);
    update(
      {
        partnerId,
        partnerAcceptanceStatus: "contacted",
        ...(early ? { requestStatus: "PARTNER_CONTACTED" } : {}),
      },
      `Contacted a partner: ${partnerId}.`
    );
  };

  const setAcceptance = (value, nextStatus, message) =>
    update(
      {
        partnerAcceptanceStatus: value,
        ...(nextStatus ? { requestStatus: nextStatus } : {}),
      },
      message
    );

  return (
    <div className="rounded-[26px] border border-line bg-white p-5 shadow-[0_24px_48px_-38px_rgba(80,50,30,0.65)]">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <button
          onClick={onClose}
          className="rounded-full border border-line bg-white px-2.5 py-1 text-[10px] font-semibold text-muted transition active:scale-95"
        >
          ← All requests
        </button>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={cx("rounded-full px-2 py-0.5 text-[9.5px] font-semibold", status.tone)}>
            {status.label}
          </span>
          {withdrawn && (
            <span className="rounded-full bg-sand px-2 py-0.5 text-[9.5px] font-semibold text-muted">
              Caller withdrew
            </span>
          )}
        </div>
      </div>

      <h2 className="tnum mt-3 font-display text-[21px] leading-tight tracking-[0.04em] text-ink">
        {request.referenceCode}
      </h2>
      <p className="mt-0.5 text-[11px] leading-snug text-muted">
        {meta.label} · {request.source} request · received {timeAgo(request.createdAt)}
      </p>

      <div className="mt-3.5">
        <SectionLabel>What the caller agreed to</SectionLabel>
        <div className="rounded-2xl border border-line bg-cream/50 px-3 py-1">
          <DetailRow label="Consent" value={request.consentGiven ? "Recorded at the IVR" : "None"} />
          <DetailRow label="Shared with partner" value={request.consentScope.shareWithPartner ? "Yes" : "No"} />
          <DetailRow label="Partner type" value={meta.partnerKey === "partnerMedical" ? "Health facility" : meta.partnerKey === "partnerLegal" ? "Legal aid provider" : "Counselling provider"} />
          <DetailRow label="Contact method" value={contact} />
          <DetailRow label="Voicemail" value="Never" tone="text-ink" />
          <DetailRow label="Language" value={request.language.toUpperCase()} />
          <DetailRow
            label="Fields shared"
            value={request.consentScope.sharedFields.join(", ").replaceAll("-", " ")}
          />
        </div>
      </div>

      <div className="mt-3.5">
        <SectionLabel>Working as</SectionLabel>
        <select
          value={actor}
          onChange={(event) => setActor(event.target.value)}
          className="w-full rounded-xl border border-line bg-white px-3 py-2 text-[11.5px] font-semibold text-ink outline-none focus:border-ink/40"
        >
          {STAFF.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-3.5">
        <SectionLabel>Assign to a staff member</SectionLabel>
        <select
          value={request.assignedAdminId || ""}
          onChange={(event) =>
            update(
              { assignedAdminId: event.target.value || null },
              event.target.value ? `Assigned to ${event.target.value}.` : "Assignment cleared."
            )
          }
          className="w-full rounded-xl border border-line bg-white px-3 py-2 text-[11.5px] font-semibold text-ink outline-none focus:border-ink/40"
        >
          <option value="">Unassigned</option>
          {STAFF.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-3.5">
        <SectionLabel>Partner coordination</SectionLabel>
        <div className="rounded-2xl border border-line bg-cream/50 p-3">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-[10.5px] font-medium text-muted">Acceptance</span>
            <span
              className={cx(
                "rounded-full px-2 py-0.5 text-[9.5px] font-semibold",
                request.partnerAcceptanceStatus === "accepted"
                  ? "bg-sage text-white"
                  : request.partnerAcceptanceStatus === "declined"
                    ? "bg-berry/10 text-berry"
                    : "bg-sand text-muted"
              )}
            >
              {acceptance}
            </span>
          </div>
          {request.partnerId && (
            <p className="mt-1.5 text-[10.5px] leading-snug text-ink/70">{request.partnerId}</p>
          )}
          <div className="mt-2 flex flex-wrap gap-1.5">
            {request.partnerAcceptanceStatus === "not_contacted" && (
              <button
                onClick={logPartner}
                disabled={withdrawn}
                className="rounded-full bg-ink px-3 py-1.5 text-[10.5px] font-semibold text-cream transition active:scale-95 disabled:opacity-40"
              >
                Log partner contact
              </button>
            )}
            {request.partnerAcceptanceStatus === "contacted" && (
              <>
                <button
                  onClick={() =>
                    setAcceptance("accepted", "ACCEPTED", "Partner accepted the request.")
                  }
                  disabled={withdrawn}
                  className="rounded-full bg-sage px-3 py-1.5 text-[10.5px] font-semibold text-white transition active:scale-95 disabled:opacity-40"
                >
                  Partner accepted
                </button>
                <button
                  onClick={() => setAcceptance("declined", "UNDER_REVIEW", "Partner declined; another partner is being sought.")}
                  disabled={withdrawn}
                  className="rounded-full border border-line bg-white px-3 py-1.5 text-[10.5px] font-semibold text-berry transition active:scale-95 disabled:opacity-40"
                >
                  Partner declined
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="mt-3.5">
        <SectionLabel>Set status</SectionLabel>
        <div className="flex flex-wrap gap-1.5">
          {nextStatuses.map((value) => (
            <button
              key={value}
              onClick={() => update({ requestStatus: value }, `Status set to ${statusLabel(value)}.`)}
              disabled={withdrawn}
              className="rounded-full border border-line bg-white px-2.5 py-1.5 text-[10.5px] font-semibold text-ink/75 transition active:scale-95 disabled:opacity-40"
            >
              {statusLabel(value)}
            </button>
          ))}
          {withdrawn && (
            <p className="text-[10.5px] leading-snug text-muted">
              The caller withdrew this request, so status changes are closed. A new request can still
              be made by calling again.
            </p>
          )}
        </div>
      </div>

      <div className="mt-3.5">
        <SectionLabel>Add a note</SectionLabel>
        <textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          rows={2}
          placeholder="What was done, without naming the caller."
          className="w-full resize-none rounded-xl border border-line bg-cream/50 px-3 py-2 text-[11.5px] leading-snug text-ink outline-none focus:border-ink/40"
        />
        <button
          onClick={() => {
            if (!note.trim()) return;
            update({}, note.trim());
            setNote("");
          }}
          disabled={!note.trim()}
          className="mt-1.5 rounded-full bg-ink px-3 py-1.5 text-[10.5px] font-semibold text-cream transition active:scale-95 disabled:opacity-40"
        >
          Add note
        </button>
      </div>

      <div className="mt-3.5">
        <SectionLabel>History</SectionLabel>
        <ul className="grid gap-1.5">
          {history.map((entry, index) => (
            <li
              key={`${entry.at}-${index}`}
              className="rounded-xl border border-line bg-white px-3 py-2"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[10.5px] font-semibold text-ink/80">
                  {statusLabel(entry.status)}
                </span>
                <span className="text-[9.5px] text-muted">{timeAgo(entry.at)}</span>
              </div>
              <p className="mt-0.5 text-[10.5px] leading-snug text-muted">
                {entry.by} · {entry.note}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default function AdminPanel({ requests = [], actions, onReset }) {
  const [unlocked, setUnlocked] = useState(false);
  const [actor, setActor] = useState(STAFF[0]);
  const [openId, setOpenId] = useState(null);
  const [note, setNote] = useState("");

  const stats = useMemo(() => {
    const count = (statuses) =>
      requests.filter((request) => statuses.includes(request.requestStatus)).length;
    return [
      { label: "New", value: count(["RECEIVED"]) },
      { label: "Under review", value: count(["UNDER_REVIEW"]) },
      { label: "With a partner", value: count(["PARTNER_CONTACTED", "ACCEPTED", "COORDINATING"]) },
      { label: "Completed", value: count(["COMPLETED"]) },
    ];
  }, [requests]);

  const sorted = useMemo(
    () =>
      [...requests].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ),
    [requests]
  );

  if (!unlocked) {
    return <PinGate onUnlock={() => setUnlocked(true)} />;
  }

  const open = openId ? requests.find((request) => request.id === openId) || null : null;

  if (open) {
    return (
      <RequestDetail
        request={open}
        actions={actions}
        actor={actor}
        setActor={setActor}
        onClose={() => {
          setOpenId(null);
          setNote("");
        }}
        note={note}
        setNote={setNote}
      />
    );
  }

  return (
    <div className="rounded-[26px] border border-line bg-white p-5 shadow-[0_24px_48px_-38px_rgba(80,50,30,0.65)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-[19px] leading-tight text-ink">Admin dashboard</h2>
          <p className="mt-1 text-[11.5px] leading-snug text-muted">
            IVR requests, consent scope and partner coordination.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Pill tone="ink" icon={<Lock size={11} />}>
            Staff only
          </Pill>
          {onReset && (
            <button
              onClick={onReset}
              className="rounded-full border border-line bg-white px-2.5 py-1 text-[10px] font-semibold text-muted transition active:scale-95"
            >
              Reset demo data
            </button>
          )}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-cream/50 px-3 py-2">
        <span className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted">
          Working as
        </span>
        <select
          value={actor}
          onChange={(event) => setActor(event.target.value)}
          className="max-w-[65%] rounded-lg border border-line bg-white px-2 py-1 text-[10.5px] font-semibold text-ink outline-none"
        >
          {STAFF.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {stats.map((stat) => (
          <Stat key={stat.label} label={stat.label} value={stat.value} />
        ))}
      </div>

      {sorted.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-line bg-cream/70 px-4 py-7 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-sand text-orange-deep">
            <ClipboardList size={19} />
          </span>
          <p className="mt-2.5 text-[12.5px] font-semibold text-ink">No IVR requests yet</p>
          <p className="mx-auto mt-1 max-w-[340px] text-[11px] leading-relaxed text-muted">
            Requests created from a call to 8091 are listed here with their reference code,
            consent scope and safe contact preference.
          </p>
        </div>
      ) : (
        <ul className="mt-4 grid gap-2">
          {sorted.map((request) => {
            const meta = CATEGORY_META[request.supportCategory] || CATEGORY_META.medical;
            const status = STATUS_META[request.requestStatus] || STATUS_META.RECEIVED;
            return (
              <li key={request.id}>
                <button
                  onClick={() => {
                    setOpenId(request.id);
                    setNote("");
                  }}
                  className="w-full rounded-2xl border border-line bg-white px-3.5 py-3 text-left transition hover:border-peach-deep/70 active:scale-[0.99]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="tnum text-[13px] font-semibold tracking-[0.06em] text-ink">
                      {request.referenceCode}
                    </span>
                    <span className={cx("rounded-full px-2 py-0.5 text-[9.5px] font-semibold", status.tone)}>
                      {status.label}
                    </span>
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10.5px] leading-snug text-muted">
                    <span className="font-semibold text-ink/70">{meta.label}</span>
                    <span>·</span>
                    <span>{request.source} request</span>
                    <span>·</span>
                    <span>{contactText(request)}</span>
                    <span>·</span>
                    <span>{timeAgo(request.createdAt)}</span>
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <span
                      className={cx(
                        "rounded-full px-2 py-0.5 text-[9px] font-semibold",
                        request.consentGiven ? "bg-sage-soft text-sage" : "bg-berry/10 text-berry"
                      )}
                    >
                      {request.consentGiven ? "Consent recorded" : "No consent"}
                    </span>
                    <span
                      className={cx(
                        "rounded-full px-2 py-0.5 text-[9px] font-semibold",
                        request.partnerAcceptanceStatus === "accepted"
                          ? "bg-sage text-white"
                          : request.partnerAcceptanceStatus === "declined"
                            ? "bg-berry/10 text-berry"
                            : "bg-sand text-muted"
                      )}
                    >
                      {PARTNER_ACCEPTANCE_LABEL[request.partnerAcceptanceStatus] || "No partner yet"}
                    </span>
                    {request.assignedAdminId && (
                      <span className="rounded-full bg-cream px-2 py-0.5 text-[9px] font-semibold text-muted">
                        {request.assignedAdminId.split(" (")[0]}
                      </span>
                    )}
                    {request.voicemailAllowed === false && (
                      <span className="rounded-full bg-cream px-2 py-0.5 text-[9px] font-semibold text-muted">
                        No voicemail
                      </span>
                    )}
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-3.5 rounded-2xl border border-line bg-sand/40 p-4">
        <SectionLabel>What arrives with each request</SectionLabel>
        <ul className="grid gap-2 sm:grid-cols-2">
          {[
            { label: "Reference code", note: "Six digits, no personal data" },
            { label: "Support category", note: "Medical, legal or psychological" },
            { label: "Consent and scope", note: "Recorded at the consent step" },
            { label: "Safe contact", note: "Chosen method and time only" },
            { label: "Contact restrictions", note: "No voicemail, no unsolicited SMS" },
            { label: "Status and partner", note: "Updated by authorised staff" },
          ].map((field) => (
            <li key={field.label} className="flex gap-2">
              <span className="mt-[6px] h-1.5 w-1.5 shrink-0 rounded-full bg-orange/70" />
              <span className="min-w-0">
                <span className="block text-[11.5px] font-semibold leading-snug text-ink">
                  {field.label}
                </span>
                <span className="block text-[10.5px] leading-snug text-muted">{field.note}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-3.5 flex items-start gap-2.5 rounded-2xl border border-sage/20 bg-sage-soft/70 p-3.5">
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-sage">
          <ShieldCheck size={14} />
        </span>
        <p className="text-[10.5px] leading-relaxed text-ink/70">
          Staff see only what is needed to coordinate support. No name, phone number or description of
          what happened is collected through the IVR, contact is made only at the caller&apos;s chosen
          time and method, and voicemail is never left.
        </p>
      </div>

      <button
        onClick={() => setUnlocked(false)}
        className="mt-3 w-full rounded-2xl border border-line bg-white px-4 py-2.5 text-[11.5px] font-semibold text-muted transition active:scale-[0.99]"
      >
        Sign out of the dashboard
      </button>
    </div>
  );
}
