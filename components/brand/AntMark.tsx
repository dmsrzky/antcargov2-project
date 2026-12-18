/**
 * Ikon semut-kardus ANT Cargo (vektor, digambar ulang dari logo supaya tajam
 * di ukuran berapa pun). Ganti dengan file vektor resmi kalau sudah ada.
 */
function cube(cx: number, cy: number, r: number) {
  const w = r * 0.866;
  const top = `${cx},${cy - r} ${cx + w},${cy - r / 2} ${cx},${cy} ${cx - w},${cy - r / 2}`;
  const left = `${cx - w},${cy - r / 2} ${cx},${cy} ${cx},${cy + r} ${cx - w},${cy + r / 2}`;
  const right = `${cx},${cy} ${cx + w},${cy - r / 2} ${cx + w},${cy + r / 2} ${cx},${cy + r}`;
  return { top, left, right };
}

export default function AntMark({ size = 36, className }: { size?: number; className?: string }) {
  const head = cube(32, 13, 10);
  const thorax = cube(32, 31, 7);
  const abdomen = cube(32, 50, 11);
  const stroke = "#1d1d1f";
  const legs = [
    "M27 29 L17 22 L13 11",
    "M37 29 L47 22 L51 11",
    "M26 32 L13 32 L7 38",
    "M38 32 L51 32 L57 38",
    "M27 35 L18 43 L15 55",
    "M37 35 L46 43 L49 55",
  ];
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <g fill="none" stroke={stroke} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
        {legs.map((d) => <path key={d} d={d} />)}
      </g>
      <g fill="none" stroke="#c9a35b" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        {legs.map((d) => <path key={d} d={d} />)}
      </g>
      {[abdomen, head, thorax].map((c, i) => (
        <g key={i} stroke={stroke} strokeWidth="1.6" strokeLinejoin="round">
          <polygon points={c.top} fill="#e2c17a" />
          <polygon points={c.left} fill="#c9a35b" />
          <polygon points={c.right} fill="#a8823f" />
        </g>
      ))}
    </svg>
  );
}

export function Wordmark({ dark = false }: { dark?: boolean }) {
  return (
    <span className="font-display leading-none tracking-tight">
      <span className="font-extrabold italic text-ant [text-shadow:0_1px_0_#1d1d1f]">ANT</span>{" "}
      <span className={dark ? "font-bold text-white" : "font-bold text-ink"}>Cargo</span>
    </span>
  );
}
