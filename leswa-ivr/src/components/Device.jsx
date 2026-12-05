import { useEffect, useState } from "react";
import { AudioBars, cx } from "../ui";
import { Battery, PhoneCall, PhoneOff, Signal, Volume2, VolumeX } from "../icons";
import Keypad from "./Keypad";
import { language } from "../i18n/languages";
import { playParts, stopAudio } from "../audio";

// The number a caller dials to reach Lesua. Change it here in one place.
const LINE_NUMBER = "8091";

const SOURCE_LABEL = {
  loading: "Loading prompt",
  muted: "Audio off",
  recording: "Recorded prompt",
  "demo-voice": "Demo voice",
  captions: "Captions only",
};

function useCallTimer(startedAt, active) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);
  if (!startedAt) return "00:00";
  const total = Math.max(0, Math.floor((now - startedAt) / 1000));
  const mm = String(Math.floor(total / 60)).padStart(2, "0");
  const ss = String(total % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

function StatusBar({ label }) {
  return (
    <div className="flex items-center justify-between px-5 pt-3.5 text-[10px] font-semibold text-ink/55">
      <span className="tracking-[0.04em]">{label}</span>
      <span className="flex items-center gap-1.5">
        <Signal size={12} />
        <Battery size={14} />
      </span>
    </div>
  );
}

function IdleScreen({ onAnswer, demoCodes }) {
  return (
    <div className="flex flex-col items-center px-5 pb-6 pt-4 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-[20px] bg-ink font-display text-[20px] text-cream shadow-[0_12px_22px_-14px_rgba(43,35,32,0.95)]">
        ለሷ
      </span>
      <p className="mt-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">Lesua IVR</p>
      <h2 className="mt-2 font-display text-[21px] leading-tight text-ink">Call the Lesua line</h2>
      <p className="mt-1.5 max-w-[250px] text-[11.5px] leading-relaxed text-muted">
        Dial this number to hear the voice menu. No app to install — a buttoned phone is enough.
      </p>

      <div className="mt-4 w-full rounded-2xl border border-line bg-white px-3.5 py-3">
        <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-muted">
          Lesua support line
        </p>
        <p className="tnum mt-1 text-[26px] font-semibold leading-none tracking-[0.16em] text-ink">
          {LINE_NUMBER}
        </p>
        <p className="mt-1.5 text-[10px] leading-snug text-muted/85">
          Amharic by default · Afaan Oromoo · Tigrinya
        </p>
      </div>

      <button
        onClick={onAnswer}
        className="mt-3 flex w-full items-center gap-3 rounded-2xl bg-ink px-3.5 py-3.5 text-left text-cream shadow-[0_18px_34px_-20px_rgba(43,35,32,0.95)] transition active:scale-[0.99]"
      >
        <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sage/25 text-sage-soft">
          <span className="ping-soft absolute inset-0 rounded-full bg-sage/25" />
          <PhoneCall size={18} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-semibold leading-snug">Call {LINE_NUMBER}</span>
          <span className="mt-0.5 block text-[10.5px] text-cream/60">
            The demo answers this number
          </span>
        </span>
        <span className="rounded-full border border-cream/20 px-2 py-1 text-[9px] font-semibold tracking-[0.14em] text-cream/50">
          CALL
        </span>
      </button>

      <p className="mt-4 max-w-[250px] text-[10.5px] leading-relaxed text-muted/80">
        Works like a buttoned phone: keypad only, prompts played as audio recordings.
      </p>

      {demoCodes && demoCodes.length > 0 && (
        <div className="mt-4 w-full rounded-2xl border border-line bg-white/80 px-3 py-2.5 text-left">
          <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-muted">
            Demo codes · synthetic
          </p>
          <ul className="mt-1.5 grid gap-1">
            {demoCodes.map((entry) => (
              <li key={entry.code} className="flex items-baseline justify-between gap-3">
                <span className="tnum text-[11px] font-semibold text-ink/80">{entry.code}</span>
                <span className="tnum text-[10px] text-muted">access {entry.access}</span>
              </li>
            ))}
          </ul>
          <p className="mt-1.5 text-[9.5px] leading-snug text-muted/80">
            For the request progress check in the demo.
          </p>
        </div>
      )}
    </div>
  );
}

function InfoCard({ card, alert }) {
  return (
    <div
      className={cx(
        "mt-3 rounded-2xl border p-3.5",
        alert ? "border-peach-deep bg-peach/40" : "border-line bg-white"
      )}
    >
      <p
        className={cx(
          "text-[9.5px] font-semibold uppercase tracking-[0.16em]",
          alert ? "text-orange-deep" : "text-muted"
        )}
      >
        {card.title}
      </p>
      <ul className="mt-2 grid gap-1.5">
        {card.rows.map((row, index) => (
          <li key={`${row.label}-${index}`} className="flex items-baseline justify-between gap-3">
            {row.number ? (
              <>
                <span className="tnum shrink-0 text-[16px] font-semibold tracking-[0.06em] text-ink">
                  {row.number}
                </span>
                <span className="min-w-0 text-right text-[10.5px] leading-snug text-ink/70">
                  {row.label}
                </span>
              </>
            ) : (
              <>
                <span className="min-w-0 text-[10.5px] font-medium leading-snug text-ink/60">
                  {row.label}
                </span>
                <span className="tnum shrink-0 text-right text-[12px] font-semibold leading-snug text-ink">
                  {row.value}
                </span>
              </>
            )}
          </li>
        ))}
      </ul>
      {card.note && (
        <p
          className={cx(
            "mt-2 border-t pt-2 text-[10px] leading-snug",
            alert ? "border-peach-deep/70 text-orange-deep" : "border-line/80 text-muted"
          )}
        >
          {card.note}
        </p>
      )}
    </div>
  );
}

function keyRange(options) {
  const digits = options
    .map((o) => o.key)
    .filter((k) => /^\d$/.test(k))
    .map(Number)
    .sort((a, b) => a - b);
  if (digits.length < 2) return null;
  const contiguous = digits[digits.length - 1] - digits[0] === digits.length - 1;
  return contiguous ? `${digits[0]}–${digits[digits.length - 1]}` : null;
}

function ConnectedScreen({ call, view, audioOn, onToggleAudio, onHangUp, onKey }) {
  const lang = language(call.lang);
  const timer = useCallTimer(call.startedAt, true);
  const [source, setSource] = useState("loading");
  const [playing, setPlaying] = useState(false);
  const range = keyRange(view.options);

  useEffect(() => {
    if (!audioOn) {
      stopAudio();
      setSource("muted");
      setPlaying(false);
      return;
    }
    playParts({
      parts: view.parts,
      lang: call.lang,
      demoVoice: true,
      onSource: (next) => {
        setSource(next);
        setPlaying(next === "recording" || next === "demo-voice");
      },
      onDone: () => setPlaying(false),
    });
  }, [call.step, call.lang, call.seq, audioOn]);

  useEffect(() => () => stopAudio(), []);

  const badgeTone =
    source === "recording" ? "text-sage" : source === "demo-voice" ? "text-ochre" : "text-muted";

  return (
    <div className="px-5 pb-5 pt-4">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sage/12 px-2.5 py-1 text-[10px] font-semibold text-sage">
          <span className="h-1.5 w-1.5 rounded-full bg-sage" />
          Connected · {LINE_NUMBER}
        </span>
        <span className="tnum text-[10.5px] font-semibold text-muted">{timer}</span>
      </div>

      <div className="mt-3.5 rounded-2xl border border-line bg-white p-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted">
            Voice prompt · {lang.english}
          </span>
          <div className="flex items-center gap-2">
            {playing ? <AudioBars /> : null}
            <button
              onClick={onToggleAudio}
              aria-label={audioOn ? "Turn prompt audio off" : "Turn prompt audio on"}
              aria-pressed={audioOn}
              className={cx(
                "flex h-7 w-7 items-center justify-center rounded-full border transition active:scale-95",
                audioOn ? "border-line bg-cream text-ink/70" : "border-line bg-white text-muted"
              )}
            >
              {audioOn ? <Volume2 size={14} /> : <VolumeX size={14} />}
            </button>
          </div>
        </div>

        {view.noticeText && (
          <p className="mt-2 text-[10.5px] font-semibold leading-snug text-orange-deep">
            {view.noticeText}
          </p>
        )}

        <p
          lang={call.lang}
          className="mt-2 max-h-[150px] overflow-y-auto pr-1 text-[12.5px] leading-[1.8] text-ink"
          aria-live="polite"
        >
          {view.prompt}
        </p>

        <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-line/80 pt-2">
          <span className={cx("text-[9.5px] font-semibold uppercase tracking-[0.12em]", badgeTone)}>
            {SOURCE_LABEL[source] || SOURCE_LABEL.captions}
          </span>
          <span className="text-[9.5px] text-muted/80">
            {audioOn
              ? source === "captions"
                ? "· recording pending, text shown"
                : "· played to the caller"
              : "· captions only"}
          </span>
        </div>
      </div>

      {view.input && (
        <div className="mt-3 rounded-2xl border border-line bg-white p-3.5">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted">
            {view.input.label}
          </p>
          <div className="mt-2 flex items-center gap-1.5">
            {Array.from({ length: view.input.length }).map((_, index) => (
              <span
                key={index}
                className={cx(
                  "tnum flex h-8 w-6 items-center justify-center rounded-md border text-[14px] font-semibold",
                  view.input.value[index]
                    ? "border-ink/30 bg-sand text-ink"
                    : "border-line bg-cream text-muted/40"
                )}
              >
                {view.input.value[index] || "–"}
              </span>
            ))}
          </div>
          <p className="mt-2 text-[9.5px] text-muted/80">* delete · # confirm · 9 back</p>
        </div>
      )}

      {view.card && <InfoCard card={view.card} alert={call.step === "emergency"} />}

      {view.options.length > 0 && (
        <>
          <div className="mt-3.5 flex items-baseline justify-between gap-2">
            <span className="min-w-0 truncate text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted">
              {view.optionsLabel}
            </span>
            {range && <span className="shrink-0 text-[9.5px] text-muted/80">press {range}</span>}
          </div>
          <div className="mt-1.5 grid grid-cols-2 gap-1.5">
            {view.options.map((option) => (
              <button
                key={option.key}
                onClick={() => onKey(option.key)}
                className="flex items-center gap-2 rounded-xl border border-line bg-white px-2.5 py-2 text-left text-[11.5px] font-semibold text-ink/75 transition active:scale-[0.98] active:bg-sand"
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-sand text-[10px] font-bold text-muted">
                  {option.key}
                </span>
                <span className="min-w-0 leading-snug" lang={option.lang}>
                  {option.label}
                </span>
              </button>
            ))}
          </div>
        </>
      )}

      <div className="mt-3.5">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted">
            Keypad
          </span>
          <span className="text-[9.5px] text-muted/80">9 back · 0 repeat</span>
        </div>
        <Keypad onKey={onKey} />
      </div>

      <div className="mt-3.5 flex items-center justify-between gap-3 border-t border-line pt-3">
        <p className="text-[10px] leading-snug text-muted">You may end the call at any time.</p>
        <button
          onClick={onHangUp}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-berry/10 px-3 py-2 text-[11px] font-semibold text-berry transition active:scale-95"
        >
          <PhoneOff size={13} />
          End call
        </button>
      </div>
    </div>
  );
}

function EndedScreen({ call, onNewCall }) {
  const submitted = call.submitted;
  const withdrawn = call.endReason === "withdrawn";
  return (
    <div className="rise flex flex-col items-center px-5 pb-6 pt-6 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sand text-muted">
        <PhoneOff size={20} />
      </span>
      <h2 className="mt-3 font-display text-[20px] leading-tight text-ink">Call ended</h2>
      {withdrawn ? (
        <>
          <p className="mt-1.5 max-w-[250px] text-[11.5px] leading-relaxed text-muted">
            You withdrew this request. Lesua will not contact you about it, and emergency numbers
            stay in the information menu.
          </p>
          {submitted && submitted.code && (
            <p className="tnum mt-1.5 rounded-xl border border-line bg-white px-3 py-1.5 text-[15px] font-semibold tracking-[0.12em] text-ink">
              {submitted.code}
            </p>
          )}
        </>
      ) : submitted ? (
        <>
          <p className="mt-1.5 max-w-[250px] text-[11.5px] leading-relaxed text-muted">
            Your consented request was sent to the Lesua admin team. Reference code
          </p>
          <p className="tnum mt-1.5 rounded-xl border border-line bg-white px-3 py-1.5 text-[15px] font-semibold tracking-[0.12em] text-ink">
            {submitted.code}
          </p>
          <p className="mt-1.5 max-w-[250px] text-[10.5px] leading-relaxed text-muted">
            Keep it with your private access code to check progress.
          </p>
        </>
      ) : (
        <p className="mt-1.5 max-w-[250px] text-[11.5px] leading-relaxed text-muted">
          The call to {LINE_NUMBER} has ended. No request was sent — a request is only sent when you
          press 1 at the consent step.
        </p>
      )}
      <button
        onClick={onNewCall}
        className="mt-5 w-full rounded-2xl bg-ink px-4 py-3 text-[12.5px] font-semibold text-cream shadow-[0_16px_30px_-20px_rgba(43,35,32,0.95)] active:scale-[0.99]"
      >
        Call {LINE_NUMBER} again
      </button>
      <p className="mt-3 text-[10px] text-muted/80">
        {language(call.lang).english} was selected for this call.
      </p>
    </div>
  );
}

export default function Device({
  call,
  view,
  audioOn,
  demoCodes,
  onAnswer,
  onHangUp,
  onNewCall,
  onKey,
  onToggleAudio,
}) {
  const label = `Lesua IVR · ${LINE_NUMBER}`;

  return (
    <div className="mx-auto w-full max-w-[400px]">
      <div className="rounded-[38px] border border-line bg-white p-2.5 shadow-[0_44px_80px_-56px_rgba(80,50,30,0.85)]">
        <div className="overflow-hidden rounded-[30px] border border-line/70 bg-cream">
          <StatusBar label={label} />
          <div className="mt-1.5 flex justify-center">
            <span className="h-1 w-14 rounded-full bg-ink/15" />
          </div>
          {call.stage === "idle" && <IdleScreen onAnswer={onAnswer} demoCodes={demoCodes} />}
          {call.stage === "connected" && view && (
            <ConnectedScreen
              call={call}
              view={view}
              audioOn={audioOn}
              onToggleAudio={onToggleAudio}
              onHangUp={onHangUp}
              onKey={onKey}
            />
          )}
          {call.stage === "ended" && <EndedScreen call={call} onNewCall={onNewCall} />}
        </div>
      </div>
      <p className="mt-3 text-center text-[10.5px] leading-relaxed text-muted/90">
        Dial {LINE_NUMBER} · the call, keypad and recorded prompts run on this page only.
      </p>
    </div>
  );
}
