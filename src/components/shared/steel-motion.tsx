import { CatalogMotion } from "./catalog-motion";
import { Ruler, Settings2, PenTool } from "lucide-react";

export function SteelMotion({ variant }: { variant: "catalog" | "custom" }) {
  if (variant === "catalog") return <CatalogMotion />;
  const icons = [Ruler, Settings2, PenTool];
  const metal = `url(#${variant}-metal)`;
  return (
    <div className={`steel-motion steel-motion-${variant}`} aria-hidden="true">
      <svg viewBox="0 0 520 300" focusable="false">
        <defs>
          <linearGradient id={`${variant}-metal`} x2="1" y2=".35">
            <stop stopColor="#639bd4" />
            <stop offset=".24" stopColor="#bfe2ff" />
            <stop offset=".43" stopColor="#f3fcff" />
            <stop offset=".68" stopColor="#80b4e5" />
            <stop offset="1" stopColor="#d8f3ff" />
          </linearGradient>
          <pattern id={`${variant}-grid`} width="24" height="24" patternUnits="userSpaceOnUse">
            <circle cx="12" cy="12" r="1" fill="#97d6ff" opacity=".25" />
          </pattern>
        </defs>
        <rect width="520" height="300" fill={`url(#${variant}-grid)`} />
        <g fill="none" stroke="#80c9ff" strokeOpacity=".32">
          <ellipse cx="260" cy="150" rx="222" ry="103" transform="rotate(-12 260 150)" />
          <ellipse
            className="steel-orbit"
            cx="260"
            cy="150"
            rx="226"
            ry="118"
            strokeDasharray="3 8"
            transform="rotate(16 260 150)"
          />
        </g>
        <g stroke="#8fd7ff" fill="none">
          <path d="M128 218v34m264-34v34m-264-9h264M109 90v125m-9-125h22m-22 125h22" />
          <path d="M123 248l10-10m254 10 10-10M104 95l10-10m-10 135 10-10" />
          <path d="M140 243h240" strokeWidth="7" strokeDasharray="1 11" />
        </g>
        <rect x="128" y="97" width="264" height="126" rx="12" fill="#3977b1" />
        <rect x="128" y="90" width="264" height="126" rx="12" fill={metal} stroke="#eefaff" />
        {[150, 370].map((x) =>
          [112, 194].map((y) => (
            <circle key={x + "-" + y} cx={x} cy={y} r="8" fill="#153558" stroke="#679bc7" strokeWidth="3" />
          )),
        )}
        <path d="M184 153H336" stroke="#347ab7" strokeDasharray="4 4" />
        <path className="steel-cut" d="M184 153H336" stroke="#133554" strokeWidth="5" strokeLinecap="round" />
        <g className="steel-tool">
          <path d="M184 114v39" stroke="#0b92e4" strokeWidth="6" />
          <path d="M184 114v39" stroke="white" strokeWidth="2" />
          <path d="M159 48h50v43l-18 27h-14l-18-27Z" fill="#2468ad" stroke="#bbecff" />
          <rect x="155" y="65" width="58" height="21" rx="4" fill={metal} />
          <circle className="steel-flare" cx="184" cy="153" r="12" fill="#41ceff" />
          <circle cx="184" cy="153" r="5" fill="white" />
        </g>
        {icons.map((Icon, index) => (
          <g key={index} transform={["translate(72 82)", "translate(455 130)", "translate(86 230)"][index]}>
            <circle r="22" fill="#174674" stroke="#7acbff" />
            <Icon x="-10" y="-10" size={20} stroke="#e2f6ff" strokeWidth={1.7} />
          </g>
        ))}
      </svg>
    </div>
  );
}
