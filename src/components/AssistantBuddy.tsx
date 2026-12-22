import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { BuddyFigure, prefersReducedMotion, useBuddyPaints, useLookAtCursor } from './BuddyFace';

const MARGIN = 10;
/** The same size as --size in the .zv-buddy style. */
const FIGURE_WIDTH = 50;
const FIGURE_HEIGHT = 60;
const PLAYS = ['wave', 'hop', 'tilt'] as const;

type Phase = 'idle' | 'held' | 'chute' | 'rocket' | 'landed';

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * The Assistant, always at home in the bottom right corner. Its eyes follow the cursor and a click
 * opens the chat. It can be picked up, but it always goes home by itself: from above it comes down
 * with a parachute, from the side it flies back with its rocket.
 */
export function AssistantBuddy({ label, onOpen }: { label: string; onOpen: () => void }) {
  const root = useRef<HTMLButtonElement>(null);
  const figure = useRef<SVGSVGElement>(null);
  const paints = useBuddyPaints();
  const [phase, setPhase] = useState<Phase>('idle');
  const [play, setPlay] = useState<(typeof PLAYS)[number] | null>(null);
  /** How far it is from home: x is negative to the left, lift is up. */
  const away = useRef({ x: 0, lift: 0, frame: 0, timer: 0 });
  const grab = useRef<{ x: number; y: number; startX: number; startLift: number; lastX: number; moved: boolean } | null>(null);
  const dragged = useRef(false);
  useLookAtCursor(figure);

  const paint = (lean: number) => {
    const style = root.current?.style;
    style?.setProperty('--x', away.current.x.toFixed(1));
    style?.setProperty('--lift', away.current.lift.toFixed(1));
    style?.setProperty('--lean', lean.toFixed(1));
  };

  const stop = () => {
    cancelAnimationFrame(away.current.frame);
    window.clearTimeout(away.current.timer);
  };
  useEffect(() => stop, []);

  // Every now and then it plays for a moment, so it feels alive without being in the way.
  useEffect(() => {
    if (phase !== 'idle' || prefersReducedMotion()) return;
    let timer = 0;
    let turn = Math.floor(Math.random() * PLAYS.length);
    const next = () => {
      timer = window.setTimeout(() => {
        if (!document.hidden) setPlay(PLAYS[turn++ % PLAYS.length]);
        timer = window.setTimeout(() => { setPlay(null); next(); }, 1500);
      }, 7000 + Math.random() * 6000);
    };
    next();
    return () => { window.clearTimeout(timer); setPlay(null); };
  }, [phase]);

  const land = () => {
    away.current.x = 0;
    away.current.lift = 0;
    paint(0);
    setPhase('landed');
    away.current.timer = window.setTimeout(() => setPhase('idle'), 900);
  };

  const animate = (seconds: number, draw: (t: number) => void) => {
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 1000 / seconds);
      if (t >= 1) return land();
      draw(t);
      away.current.frame = requestAnimationFrame(step);
    };
    away.current.frame = requestAnimationFrame(step);
  };

  const goHome = () => {
    const { x, lift } = away.current;
    const distance = Math.hypot(x, lift);
    if (distance < 6 || prefersReducedMotion()) return land();
    if (lift > Math.abs(x) && lift > 60) {
      // From above: a short drop while the parachute opens, then a steady descent that drifts home.
      setPhase('chute');
      animate(0.5 + lift / 210, (t) => {
        const fallen = t < 0.12 ? 0.6 * t + 3.3 * t * t : 0.1195 + (t - 0.12) * (0.8805 / 0.88);
        away.current.lift = lift * (1 - fallen);
        away.current.x = x * (1 - ease(t));
        paint(0);
      });
      return;
    }
    // From the side: it leans toward home, flies in a low arc and straightens up to land.
    setPhase('rocket');
    const arc = clamp(distance * 0.16, 14, 90);
    animate(clamp(distance / 620, 0.55, 1.7), (t) => {
      const flown = ease(t);
      away.current.x = x * (1 - flown);
      away.current.lift = lift * (1 - flown) + Math.sin(Math.PI * t) * arc;
      paint(-Math.sign(x) * 38 * Math.sin(Math.PI * Math.min(1, t * 1.08)) * Math.min(1, Math.abs(x) / 120));
    });
  };

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    dragged.current = false;
    stop();
    event.currentTarget.setPointerCapture(event.pointerId);
    grab.current = {
      x: event.clientX, y: event.clientY, startX: away.current.x, startLift: away.current.lift, lastX: event.clientX, moved: false,
    };
  };

  const onPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const from = grab.current;
    if (!from) return;
    if (!from.moved && Math.hypot(event.clientX - from.x, event.clientY - from.y) < 5) return;
    if (!from.moved) {
      from.moved = true;
      setPhase('held');
    }
    const width = document.documentElement.clientWidth;
    away.current.x = clamp(from.startX + event.clientX - from.x, FIGURE_WIDTH + MARGIN * 2 - width, 0);
    away.current.lift = clamp(from.startLift + from.y - event.clientY, 0, window.innerHeight - FIGURE_HEIGHT - 24);
    // It hangs from the cursor and leans back against the movement.
    paint(clamp((event.clientX - from.lastX) * -1.6, -22, 22));
    from.lastX = event.clientX;
  };

  const release = () => {
    const from = grab.current;
    if (!from) return;
    grab.current = null;
    // Catching it in the air is not a click either.
    dragged.current = from.moved || Math.hypot(from.startX, from.startLift) > 6;
    goHome();
  };

  return (
    <button
      ref={root}
      type="button"
      className="zv-buddy"
      data-phase={phase}
      data-play={play ?? undefined}
      aria-label={label}
      title={phase === 'idle' ? label : undefined}
      onClick={() => { if (!dragged.current) onOpen(); dragged.current = false; }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <span className="zv-buddy-shadow" aria-hidden="true" />
      <span className="zv-buddy-air" aria-hidden="true">
        <svg className="zv-buddy-chute" viewBox="0 0 120 84">
          <path d="M8 44 54 83M34 41 57 83M60 40V83M86 41 63 83M112 44 66 83" fill="none" stroke="#8b98c4" strokeWidth="1.1" />
          <path d="M6 45C6 17 30 2 60 2s54 15 54 43c-8-6-19-6-27-1-8-6-19-6-27 0-8-6-19-6-27 0-8-5-19-5-27 1Z" fill={paints.blue} />
          <path d="M33 44C33 22 44 5 60 2c16 3 27 20 27 42-8-6-19-6-27 0-8-6-19-6-27 0Z" fill={paints.shell} />
          <path d="M14 27C22 13 38 6 54 5" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity=".35" />
        </svg>
        <svg ref={figure} className="zv-buddy-body" viewBox="0 0 96 116">
          <BuddyFigure paints={paints}>
            <g className="zv-buddy-smoke">
              {[0, 1, 2].map((puff) => <circle key={puff} cx="48" cy="128" r="6" style={{ animationDelay: `${puff * 0.15}s` }} />)}
            </g>
            <g className="zv-buddy-flame">
              <path d="M37 101c-2 14 6 20 11 36 5-16 13-22 11-36Z" fill="#fb923c" />
              <path d="M41 101c-1 10 4 14 7 24 3-10 8-14 7-24Z" fill="#fde68a" />
            </g>
          </BuddyFigure>
        </svg>
      </span>
    </button>
  );
}
