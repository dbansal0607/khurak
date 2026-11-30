import { markers } from "@/lib/domain";

export type PackageForm = "tablet" | "capsule" | "ml" | "drop";

export function inferPackageForm(medicine: {
  name?: string;
  strength?: string;
  formulation?: string;
  instructions?: readonly { unit?: string }[];
  occurrences?: readonly { unit?: string }[];
}): PackageForm {
  const form = (medicine.formulation || "").toLowerCase();
  if (/drop/.test(form)) return "drop";
  if (/cap/.test(form)) return "capsule";
  if (/syrup|liquid|susp|solution|\bml\b|tonic/.test(form)) return "ml";
  if (/tab|pill|blister/.test(form)) return "tablet";
  const units = [
    ...(medicine.instructions || []).map((i) => i.unit || ""),
    ...(medicine.occurrences || []).map((o) => o.unit || ""),
  ].filter(Boolean);
  if (units.includes("drop")) return "drop";
  if (units.includes("ml")) return "ml";
  if (units.includes("capsule")) return "capsule";
  const label = `${medicine.name || ""} ${medicine.strength || ""}`.toLowerCase();
  if (/\b(?:drop|drops|eye\s*drop|ear\s*drop|nasal)\b/.test(label))
    return "drop";
  if (/\b(?:syp|syrup|susp|suspension|elixir|tonic|solution)\b|\b\d+\s*ml\b/.test(label))
    return "ml";
  if (/\b(?:cap|caps|capsule|capsules)\b/.test(label)) return "capsule";
  return "tablet";
}

export function ShapeGlyph({
  number,
  size = 24,
  mono = false,
}: {
  number: number;
  size?: number;
  mono?: boolean;
}) {
  const index = Math.max(0, Math.min(markers.length - 1, number - 1));
  const color = mono ? "currentColor" : markers[index][3];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      aria-hidden="true"
      style={{ display: "block", flexShrink: 0 }}
    >
      {index === 0 && (
        <circle cx="14" cy="14" r="11" fill={color} stroke="#142e29" strokeWidth="1.5" />
      )}
      {index === 1 && (
        <polygon points="14,2.5 25.5,24 2.5,24" fill={color} stroke="#142e29" strokeWidth="1.5" strokeLinejoin="round" />
      )}
      {index === 2 && (
        <rect x="3.5" y="3.5" width="21" height="21" rx="2.5" fill={color} stroke="#142e29" strokeWidth="1.5" />
      )}
      {index === 3 && (
        <polygon points="14,2 26,14 14,26 2,14" fill={color} stroke="#142e29" strokeWidth="1.5" strokeLinejoin="round" />
      )}
      {index === 4 && (
        <polygon
          points="14,2 17.6,9.5 25.8,10.6 19.8,16.4 21.3,24.5 14,20.6 6.7,24.5 8.2,16.4 2.2,10.6 10.4,9.5"
          fill={color}
          stroke="#142e29"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      )}
      {index === 5 && (
        <polygon
          points="14,2.2 24.4,8.1 24.4,19.9 14,25.8 3.6,19.9 3.6,8.1"
          fill={color}
          stroke="#142e29"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

export function PackageFormVisual({
  form,
  number,
  label,
}: {
  form: PackageForm;
  number: number;
  label: string;
}) {
  const index = Math.max(0, Math.min(markers.length - 1, number - 1));
  const accent = markers[index][3];

  if (form === "ml") {
    return (
      <svg
        viewBox="0 0 180 116"
        role="img"
        aria-label={label}
        style={{ width: "100%", height: "auto", display: "block" }}
      >
        <rect x="1" y="1" width="178" height="114" rx="12" fill="#f9f5e8" stroke="#c3d0c4" />
        {/* Amber syrup bottle */}
        <rect x="48" y="11" width="28" height="14" rx="3" fill="#2b5a4e" stroke="#183830" strokeWidth="1.5" />
        <path d="M51 25h22l11 16v58a7 7 0 0 1-7 7H47a7 7 0 0 1-7-7V41Z" fill="#b7662a" stroke="#4a2710" strokeWidth="1.7" />
        <path d="M47 45h30v44H47z" fill="#fffdf7" stroke="#c7bfab" strokeWidth="1.2" />
        <rect x="47" y="45" width="30" height="9" fill={accent} />
        <text x="62" y="69" textAnchor="middle" fontSize="13" fontWeight="800" fill="#173b36">
          #{number}
        </text>
        <path d="M52 77h20M54 83h16" stroke="#5b6f65" strokeWidth="2" strokeLinecap="round" />
        {/* Graduated dosing cup */}
        <path d="M104 65h36l-4 41h-28Z" fill="#e6f2ed" stroke="#2d5f54" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M111 76h12M112 85h10M113 94h8" stroke="#2d5f54" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M107 86h30l-2 20h-26Z" fill="#d98a42" opacity="0.55" />
      </svg>
    );
  }

  if (form === "drop") {
    return (
      <svg
        viewBox="0 0 180 116"
        role="img"
        aria-label={label}
        style={{ width: "100%", height: "auto", display: "block" }}
      >
        <rect x="1" y="1" width="178" height="114" rx="12" fill="#f9f5e8" stroke="#c3d0c4" />
        {/* Precision dropper bottle */}
        <path d="M84 12h12l3 16H81Z" fill="#dce7e2" stroke="#1d443b" strokeWidth="1.5" strokeLinejoin="round" />
        <rect x="75" y="28" width="30" height="11" rx="2.5" fill={accent} stroke="#183830" strokeWidth="1.5" />
        <rect x="64" y="39" width="52" height="65" rx="10" fill="#fffdf8" stroke="#20453d" strokeWidth="1.7" />
        <rect x="68" y="49" width="44" height="42" rx="4" fill="#edf4ee" stroke="#b9cabf" />
        <circle cx="90" cy="64" r="10" fill={accent} />
        <text x="90" y="68" textAnchor="middle" fontSize="12" fontWeight="800" fill="#fff">
          {number}
        </text>
        <path d="M77 82h26" stroke="#365c50" strokeWidth="2.2" strokeLinecap="round" />
        {/* Droplet icon */}
        <path d="M138 56c0 0 8 10 8 15a8 8 0 0 1-16 0c0-5 8-15 8-15Z" fill="#2d7a72" opacity="0.82" />
      </svg>
    );
  }

  if (form === "capsule") {
    return (
      <svg
        viewBox="0 0 180 116"
        role="img"
        aria-label={label}
        style={{ width: "100%", height: "auto", display: "block" }}
      >
        <rect x="1" y="1" width="178" height="114" rx="12" fill="#f9f5e8" stroke="#c3d0c4" />
        {/* Capsule blister strip */}
        <rect x="20" y="14" width="140" height="88" rx="10" fill="#e6ece7" stroke="#536d63" strokeWidth="1.6" />
        <rect x="26" y="20" width="128" height="15" rx="4" fill={accent} opacity="0.9" />
        <text x="35" y="31" fontSize="11" fontWeight="800" fill="#fff">
          #{number}
        </text>
        <path d="M55 27.5h86" stroke="#fff9eb" strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />
        {[46, 90, 134].map((cx) =>
          [53, 83].map((cy) => (
            <g key={`${cx}-${cy}`}>
              <rect x={cx - 17} y={cy - 11} width="34" height="22" rx="11" fill="#f9fbf8" stroke="#8aa195" strokeWidth="1.2" />
              <rect x={cx - 12} y={cy - 7} width="24" height="14" rx="7" fill="#c7643b" stroke="#223e36" strokeWidth="1.2" />
              <path d={`M${cx} ${cy - 7}h5a7 7 0 0 1 0 14h-5Z`} fill="#f5e6c8" />
            </g>
          )),
        )}
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 180 116"
      role="img"
      aria-label={label}
      style={{ width: "100%", height: "auto", display: "block" }}
    >
      <rect x="1" y="1" width="178" height="114" rx="12" fill="#f9f5e8" stroke="#c3d0c4" />
      {/* Tablet blister strip */}
      <rect x="20" y="14" width="140" height="88" rx="10" fill="#e3eae5" stroke="#536d63" strokeWidth="1.6" />
      <rect x="26" y="20" width="128" height="15" rx="4" fill={accent} opacity="0.92" />
      <text x="35" y="31" fontSize="11" fontWeight="800" fill="#fff">
        #{number}
      </text>
      <path d="M55 27.5h86" stroke="#fff9eb" strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />
      {[46, 90, 134].map((cx) =>
        [53, 83].map((cy) => (
          <g key={`${cx}-${cy}`}>
            <circle cx={cx} cy={cy} r="13" fill="#f7faf7" stroke="#89a094" strokeWidth="1.2" />
            <circle cx={cx} cy={cy} r="9.5" fill="#fffefa" stroke="#26473d" strokeWidth="1.3" />
            <line x1={cx - 6} y1={cy} x2={cx + 6} y2={cy} stroke="#9fb1a6" strokeWidth="1.2" />
          </g>
        )),
      )}
    </svg>
  );
}
