/**
 * Background art for the Home status card: concentric "vault" rings, a dot grid and a soft glow
 * whose colour follows the shift state. Drawn in SVG (no image files, nothing loaded from the
 * internet) and purely decorative.
 */
export type HeroMood = 'ready' | 'waiting' | 'standby';

const GLOW: Record<HeroMood, string> = {
  ready: '#34d399',
  waiting: '#fbbf24',
  standby: '#8ea2ff',
};

export function HeroArt({ mood }: { mood: HeroMood }) {
  const glow = GLOW[mood];
  const rings = [120, 190, 260, 330, 400];
  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox="0 0 1000 340"
      preserveAspectRatio="xMaxYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="zv-hero-base" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1a2670" />
          <stop offset="0.55" stopColor="#24389e" />
          <stop offset="1" stopColor="#141d58" />
        </linearGradient>
        <radialGradient id={`zv-hero-glow-${mood}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={glow} stopOpacity="0.42" />
          <stop offset="0.45" stopColor={glow} stopOpacity="0.12" />
          <stop offset="1" stopColor={glow} stopOpacity="0" />
        </radialGradient>
        <radialGradient id="zv-hero-light" cx="0.15" cy="0" r="0.8">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.10" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <pattern id="zv-hero-dots" width="22" height="22" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.3" fill="#ffffff" fillOpacity="0.16" />
        </pattern>
        <linearGradient id="zv-hero-fade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0.9" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id="zv-hero-dots-mask">
          <rect width="460" height="340" fill="url(#zv-hero-fade)" />
        </mask>
      </defs>

      <rect width="1000" height="340" fill="url(#zv-hero-base)" />
      <rect width="1000" height="340" fill="url(#zv-hero-light)" />
      <rect width="460" height="340" fill="url(#zv-hero-dots)" mask="url(#zv-hero-dots-mask)" />

      <circle cx="830" cy="170" r="300" fill={`url(#zv-hero-glow-${mood})`} />
      <g fill="none" stroke="#ffffff" transform="rotate(-8 830 170)">
        {rings.map((size, index) => (
          <rect
            key={size}
            x={830 - size / 2}
            y={170 - size / 2}
            width={size}
            height={size}
            rx={size * 0.26}
            strokeOpacity={0.15 - index * 0.022}
            strokeWidth={index === 0 ? 2 : 1.25}
          />
        ))}
        {/* Bolt marks on the inner ring, like a vault door */}
        {[0, 90, 180, 270].map((angle) => (
          <rect
            key={angle}
            x={830 - 5}
            y={170 - 190 / 2 - 6}
            width="10"
            height="14"
            rx="3"
            fill="#ffffff"
            fillOpacity="0.14"
            stroke="none"
            transform={`rotate(${angle} 830 170)`}
          />
        ))}
      </g>
      <path d="M0 300 C 260 250, 520 330, 1000 260 L 1000 340 L 0 340 Z" fill="#0b123d" fillOpacity="0.28" />
    </svg>
  );
}
