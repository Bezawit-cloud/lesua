import { useEffect, useRef, useState } from "react";
import Device from "./components/Device";
import AdminPanel from "./components/AdminPanel";
import { Pill, SectionLabel, cx } from "./ui";
import { ShieldCheck } from "./icons";
import { press, startCall, endCall, idleCall, viewFor } from "./core/flow";
import { useStore } from "./core/store";

const TABS = [
  { key: "call", label: "Caller phone" },
  { key: "admin", label: "Admin" },
];

export default function App() {
  const [state, store] = useStore();
  const [call, setCall] = useState(idleCall);
  const [audioOn, setAudioOn] = useState(true);
  const [view, setView] = useState("call");

  const callView = call.stage === "connected" ? viewFor(call, store) : null;
  const handleKey = (key) => setCall((current) => press(current, key, store));
  const handlerRef = useRef(handleKey);
  handlerRef.current = handleKey;

  useEffect(() => {
    if (call.stage !== "connected") return undefined;
    const onKeyDown = (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const tag = event.target && event.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      let key = event.key;
      if (key === "Backspace") key = "*";
      if (key === "Enter") key = "#";
      if (!/^[0-9*#]$/.test(key)) return;
      event.preventDefault();
      handlerRef.current(key);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [call.stage]);

  const demoCodes = state.requests.slice(0, 3).map((request) => ({
    code: request.referenceCode,
    access: request.accessCode,
  }));

  return (
    <div className="min-h-screen px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
      <div className="mx-auto w-full max-w-6xl">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[18px] bg-ink font-display text-[19px] text-cream shadow-[0_14px_26px_-16px_rgba(43,35,32,0.95)]">
              ለሷ
            </span>
            <div className="min-w-0">
              <h1 className="font-display text-[21px] leading-tight text-ink">Lesua IVR</h1>
              <p className="text-[11.5px] leading-snug text-muted">
                Voice support line · keypad only · works on buttoned phones
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Pill tone="warn">Demo line · 8091</Pill>
            <Pill tone="sage" icon={<ShieldCheck size={12} />}>
              Consent first
            </Pill>
          </div>
        </header>

        <div className="mt-5 grid grid-cols-2 gap-1 rounded-2xl border border-line bg-white p-1 lg:hidden">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setView(tab.key)}
              aria-pressed={view === tab.key}
              className={cx(
                "rounded-xl px-3 py-2 text-[12px] font-semibold transition",
                view === tab.key ? "bg-ink text-cream" : "text-ink/60"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <main className="mt-5 grid gap-5 lg:grid-cols-[400px_minmax(0,1fr)] lg:items-start lg:gap-6">
          <section className={cx(view === "call" ? "block" : "hidden", "lg:block")}>
            <div className="mb-2.5 hidden px-0.5 lg:block">
              <SectionLabel>Caller phone</SectionLabel>
            </div>
            <Device
              call={call}
              view={callView}
              audioOn={audioOn}
              demoCodes={demoCodes}
              onAnswer={() => setCall(startCall())}
              onHangUp={() => setCall((current) => endCall(current))}
              onNewCall={() => setCall(idleCall())}
              onKey={handleKey}
              onToggleAudio={() => setAudioOn((value) => !value)}
            />
          </section>

          <section id="admin" className={cx(view === "admin" ? "block" : "hidden", "lg:block")}>
            <div className="mb-2.5 hidden px-0.5 lg:block">
              <SectionLabel>Admin</SectionLabel>
            </div>
            <AdminPanel requests={state.requests} actions={store} onReset={store.resetDemo} />
          </section>
        </main>

        <footer className="mt-8 flex flex-col gap-2 border-t border-line pt-4 text-[10.5px] leading-relaxed text-muted sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-[580px]">
            Simulated IVR demonstration: callers dial 8091 and hear recorded prompts, with the same
            text on screen, and the flow uses keypad input only. Requests reach the admin queue only
            after the caller consents, and everything here uses synthetic data.
          </p>
          <p className="shrink-0 font-semibold text-ink/50">
All seven parts · simulated demo
          </p>
        </footer>
      </div>
    </div>
  );
}
