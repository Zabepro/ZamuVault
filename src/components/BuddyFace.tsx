import { useEffect, useId, useRef, type ReactNode, type RefObject } from 'react';

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}

/**
 * Turns the eyes inside `ref` toward the mouse cursor. It only sets two CSS variables (--look-x and
 * --look-y, from -1 to 1), at most once per frame, so nothing is rendered again while the mouse moves.
 */
export function useLookAtCursor(ref: RefObject<HTMLElement | SVGSVGElement | null>, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    let frame = 0;
    let x = 0;
    let y = 0;
    const set = (lookX: number, lookY: number) => {
      ref.current?.style.setProperty('--look-x', lookX.toFixed(3));
      ref.current?.style.setProperty('--look-y', lookY.toFixed(3));
    };
    const look = () => {
      frame = 0;
      const box = ref.current?.getBoundingClientRect();
      if (!box) return;
      const dx = x - (box.left + box.width / 2);
      const dy = y - (box.top + Math.min(box.height, box.width) / 2);
      const distance = Math.hypot(dx, dy);
      // Close to the face the eyes move gently; from 90 pixels away they look all the way.
      const reach = Math.min(1, distance / 90);
      set(distance ? (dx / distance) * reach : 0, distance ? (dy / distance) * reach : 0);
    };
    const onMove = (event: PointerEvent) => {
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = requestAnimationFrame(look);
    };
    const onLeave = () => set(0, 0);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, [ref, enabled]);
}

/** The paints of one drawing. Each drawing has its own ids, so several can be on the page. */
export function useBuddyPaints() {
  const id = useId();
  const url = (name: string) => `url(#${id}${name})`;
  const defs = (
    <defs>
      <radialGradient id={`${id}shell`} cx=".34" cy=".16" r="1.02">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset=".5" stopColor="#f1f4fc" />
        <stop offset=".82" stopColor="#c9d3ec" />
        <stop offset="1" stopColor="#9dacd6" />
      </radialGradient>
      <linearGradient id={`${id}visor`} x1="0" y1="0" x2=".5" y2="1">
        <stop offset="0" stopColor="#27336f" />
        <stop offset=".55" stopColor="#10173a" />
        <stop offset="1" stopColor="#070b1f" />
      </linearGradient>
      <linearGradient id={`${id}eye`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#d9f8ff" />
        <stop offset="1" stopColor="#4cc3ff" />
      </linearGradient>
      <linearGradient id={`${id}blue`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#5b76ea" />
        <stop offset="1" stopColor="#2a43b2" />
      </linearGradient>
      <radialGradient id={`${id}glow`}>
        <stop offset="0" stopColor="#4cc3ff" stopOpacity=".55" />
        <stop offset="1" stopColor="#4cc3ff" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
  return { defs, shell: url('shell'), visor: url('visor'), eye: url('eye'), blue: url('blue'), glow: url('glow') };
}

export type BuddyPaints = ReturnType<typeof useBuddyPaints>;

/** The head of the Assistant: a white shell, a dark glass visor and two eyes of light. */
export function BuddyHead({ paints }: { paints: BuddyPaints }) {
  return (
    <g className="zv-buddy-head">
      <rect x="4" y="27" width="12" height="22" rx="6" fill={paints.blue} />
      <rect x="80" y="27" width="12" height="22" rx="6" fill={paints.blue} />
      <rect x="9" y="7" width="78" height="60" rx="28" fill={paints.shell} stroke="#b4c0e2" strokeWidth=".9" />
      <path d="M24 13.5Q34 9.5 48 9.5t24 4" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" opacity=".9" />
      <rect x="16" y="17" width="64" height="42" rx="20" fill={paints.visor} stroke="#8fa0d2" />
      <g className="zv-buddy-eyes">
        {[37, 59].map((x) => (
          <g key={x} className="zv-buddy-eye">
            <ellipse cx={x} cy="38" rx="13" ry="15" fill={paints.glow} />
            <rect className="zv-buddy-open" x={x - 5} y="30" width="10" height="16" rx="5" fill={paints.eye} />
            <path className="zv-buddy-happy" d={`M${x - 6} 41q6-9.5 12 0`} />
          </g>
        ))}
      </g>
      <path d="M22 33C23 24 29 20.5 38 20.200h15C40 23 29 27 22 33Z" fill="#fff" opacity=".13" />
    </g>
  );
}

/** The whole figure. `children` are drawn behind it, such as the rocket's flame. */
export function BuddyFigure({ paints, children }: { paints: BuddyPaints; children?: ReactNode }) {
  return (
    <>
      {paints.defs}
      {children}
      <path className="zv-buddy-arm" data-side="left" d="M25.5 75.500c-8 3-11 12.5-7.5 21.5 5.5-3 9-11.5 9.5-20Z" fill={paints.shell} stroke="#b4c0e2" strokeWidth=".7" />
      <path d="M30 75c0-6 36-6 36 0 1.5 18-6 32-18 32s-19.5-14-18-32Z" fill={paints.shell} stroke="#b4c0e2" strokeWidth=".9" />
      <path d="M33 72.500c6 3 24 3 30 0" fill="none" stroke="#7f90c6" strokeWidth="1.6" strokeLinecap="round" opacity=".55" />
      <circle cx="48" cy="87" r="8" fill={paints.blue} />
      <path d="M45 84h6l-6 6h6" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      <BuddyHead paints={paints} />
      <path className="zv-buddy-arm" data-side="right" d="M70.5 75.500c8 3 11 12.5 7.5 21.5-5.5-3-9-11.5-9.5-20Z" fill={paints.shell} stroke="#b4c0e2" strokeWidth=".7" />
    </>
  );
}

/** The Assistant's round picture in the chat. */
export function BuddyAvatar({ size, active = false, follow = false }: { size: number; active?: boolean; follow?: boolean }) {
  const ref = useRef<SVGSVGElement>(null);
  const paints = useBuddyPaints();
  useLookAtCursor(ref, follow);
  return (
    <span className="zv-buddy-avatar" data-active={active || undefined} style={{ width: size, height: size }} aria-hidden="true">
      <svg ref={ref} viewBox="0 1 96 72" width={size * 0.8} height={size * 0.6}>
        {paints.defs}
        <BuddyHead paints={paints} />
      </svg>
    </span>
  );
}

/** The Assistant in full, greeting a person in an empty chat. */
export function BuddyGreeting({ size }: { size: number }) {
  const ref = useRef<SVGSVGElement>(null);
  const paints = useBuddyPaints();
  useLookAtCursor(ref);
  return (
    <span className="zv-buddy-greeting" aria-hidden="true">
      <svg ref={ref} viewBox="0 0 96 116" width={size} height={size * 116 / 96}><BuddyFigure paints={paints} /></svg>
    </span>
  );
}
