export function cx(...parts) {
  return parts.filter(Boolean).join(" ");
}

const TONES = {
  neutral: "border-line bg-white text-muted",
  ink: "border-ink bg-ink text-cream",
  warn: "border-peach-deep bg-peach text-orange-deep",
  sage: "border-sage/25 bg-sage-soft text-sage",
  berry: "border-berry/25 bg-berry/10 text-berry",
};

export function Pill({ children, tone = "neutral", icon }) {
  return (
    <span
      className={cx(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-semibold leading-none",
        TONES[tone]
      )}
    >
      {icon}
      {children}
    </span>
  );
}

export function Card({ children, className }) {
  return (
    <div
      className={cx(
        "rounded-[26px] border border-line bg-white p-5 shadow-[0_24px_48px_-38px_rgba(80,50,30,0.65)]",
        className
      )}
    >
      {children}
    </div>
  );
}

export function SectionLabel({ children, right }) {
  return (
    <div className="mb-2.5 flex items-baseline justify-between gap-3 px-0.5">
      <h3 className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-muted">{children}</h3>
      {right}
    </div>
  );
}

export function Stat({ label, value }) {
  return (
    <div className="rounded-2xl border border-line bg-cream/80 px-3 py-2.5">
      <p className="tnum font-display text-[20px] leading-none text-ink">{value}</p>
      <p className="mt-1 text-[10.5px] font-medium leading-tight text-muted">{label}</p>
    </div>
  );
}

export function AudioBars({ className }) {
  return (
    <span className={cx("flex h-3.5 items-center gap-[2.5px]", className)} aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <span
          key={i}
          className="bar-bob h-3.5 w-[2.5px] rounded-full bg-orange"
          style={{ animationDelay: `${i * 0.14}s` }}
        />
      ))}
    </span>
  );
}
