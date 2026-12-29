import { Mail, MapPin, Phone } from "lucide-react";

const stations = [
  { Icon: Mail, x: 104, y: 110 },
  { Icon: Phone, x: 476, y: 227 },
  { Icon: MapPin, x: 226, y: 295 },
];

export function ContactMotion() {
  return (
    <div className="contact-motion">
      <svg viewBox="0 0 580 360" className="contact-art" aria-hidden="true">
        <defs>
          <linearGradient id="paper" x2="0.65" y2="1">
            <stop stopColor="#fff" />
            <stop offset="1" stopColor="#a2d9ff" />
          </linearGradient>
          <linearGradient id="fold" x2="1" y2="0.25">
            <stop stopColor="#397ec3" />
            <stop offset="1" stopColor="#88d4ff" />
          </linearGradient>
          <radialGradient id="signal">
            <stop stopColor="#349efd" stopOpacity=".34" />
            <stop offset="1" stopColor="#349efd" stopOpacity="0" />
          </radialGradient>
          <path id="flight" d="M-10 258C86 273 200 213 153 183C99 149 73 300 244 191" />
        </defs>
        <circle cx="290" cy="180" r="258" fill="url(#signal)" />
        <g fill="none" stroke="#89c8ff" strokeOpacity=".27">
          <ellipse cx="290" cy="176" rx="211" ry="116" transform="rotate(17 290 176)" />
          <ellipse
            cx="290"
            cy="176"
            rx="245"
            ry="133"
            transform="rotate(-21 290 176)"
            strokeDasharray="3 6"
          />
          <circle cx="290" cy="176" r="143" strokeOpacity=".14" />
        </g>
        <g fill="none" strokeLinecap="round">
          <use href="#flight" stroke="#91d6ff" strokeWidth="2" strokeDasharray="4 8" />
          <use
            href="#flight"
            className="contact-trail"
            stroke="#fff"
            strokeWidth="4"
            strokeDasharray="16 500"
          />
        </g>
        {stations.map(({ Icon, x, y }, index) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <circle
              className="contact-pulse"
              style={{ animationDelay: `-${index * 1.2}s` }}
              r="28"
              fill="#72caff"
            />
            <circle r="27" stroke="#7acbff" fill="#174674" />
            <Icon x="-12" y="-12" stroke="#e2f6ff" strokeWidth={1.7} />
          </g>
        ))}
        <g className="contact-plane" strokeLinejoin="round">
          <path fill="url(#fold)" d="M211 173 416 65 259 246Z" />
          <path fill="#3266a4" d="M259 246 270 184 316 205Z" />
          <path fill="url(#paper)" stroke="#ebfaff" d="M167 147 416 65 231 175Z" />
          <path fill="url(#paper)" stroke="#ebfaff" d="M259 187 416 65 351 232Z" />
          <path fill="#75bae9" d="M259 187 259 246 279 197Z" />
        </g>
        <g fill="#88dfff">
          <circle cx="189" cy="50" r="3" />
          <circle cx="406" cy="285" r="4" />
          <circle cx="515" cy="121" r="2.5" />
          <circle cx="84" cy="297" r="2" />
        </g>
      </svg>
    </div>
  );
}
