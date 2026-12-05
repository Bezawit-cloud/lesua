const KEYS = [
  { id: "1", key: "1", sub: "" },
  { id: "2", key: "2", sub: "ABC" },
  { id: "3", key: "3", sub: "DEF" },
  { id: "4", key: "4", sub: "GHI" },
  { id: "5", key: "5", sub: "JKL" },
  { id: "6", key: "6", sub: "MNO" },
  { id: "7", key: "7", sub: "PQRS" },
  { id: "8", key: "8", sub: "TUV" },
  { id: "9", key: "9", sub: "WXYZ" },
  { id: "star", key: "*", sub: "" },
  { id: "0", key: "0", sub: "+" },
  { id: "hash", key: "#", sub: "" },
];

export default function Keypad({ onKey }) {
  return (
    <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Phone keypad">
      {KEYS.map(({ id, key, sub }) => (
        <button
          key={id}
          onClick={() => onKey(key)}
          aria-label={key === "*" ? "star" : key === "#" ? "hash" : key}
          className="flex flex-col items-center justify-center rounded-xl border border-line bg-white py-2 leading-none text-ink transition active:scale-[0.97] active:bg-sand"
        >
          <span className="tnum text-[15px] font-semibold">{key}</span>
          <span className="mt-1 h-[8px] text-[8px] font-semibold tracking-[0.12em] text-muted/70">
            {sub || "\u00a0"}
          </span>
        </button>
      ))}
    </div>
  );
}
