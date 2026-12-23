import { useEffect, useRef } from 'react';
import { animate, createDrawable, createScope, stagger } from 'animejs';
import CountUp from '../reactbits/CountUp';
import { FLOORS } from '../../scene/tower-data';

const TOP = 40; const BASE = 660; const STEP = (BASE - TOP) / FLOORS;
const floors = Array.from({ length: FLOORS + 1 }, (_, i) => {
  const wave = Math.sin((i + 1) * 0.3) * 0.5 + 0.5; const half = i < 3 ? 118 : 60 + wave * 9;
  return { y: BASE - i * STEP, x1: 200 - half, x2: 200 + half };
});

const FACTS = [
  { value: 1039, label: 'homes with two or three bedrooms' },
  { value: 11.06, label: 'acres between the road and the beach' },
  { value: 2.7, label: 'acres of raised garden on the podium' }
];

export const Elevation = () => {
  const root = useRef(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let scope;
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      watch.disconnect();
      scope = createScope({ root }).add(() => {
        animate(createDrawable('.floor-line'), { draw: ['0 0', '0 1'], duration: 900, delay: stagger(34), ease: 'outQuart' });
        animate(createDrawable('.drawn'), { draw: ['0 0', '0 1'], duration: 2200, ease: 'inOutQuad' });
        animate('.note', { opacity: [0, 1], translateX: [12, 0], duration: 700, delay: stagger(220, { start: 1100 }), ease: 'outQuad' });
      });
    }, { threshold: 0.25 });
    watch.observe(root.current);
    return () => { watch.disconnect(); scope?.revert(); };
  }, []);

  return (
    <section ref={root} className="on-dark band bg-deep text-foam">
      <div className="wrap grid gap-14 lg:grid-cols-[1fr_1.05fr] lg:items-center">
        <svg viewBox="-40 14 470 716" role="img" aria-label="Line drawing of the tower: 41 floors, 135 metres, on a three-floor podium" className="w-full max-h-[84svh] stroke-foam" fill="none">
          <path className="drawn" d={`M ${floors.slice(3).map((f) => `${f.x1} ${f.y}`).join(' L ')}`} />
          <path className="drawn" d={`M ${floors.slice(3).map((f) => `${f.x2} ${f.y}`).join(' L ')}`} />
          {floors.map((f) => <line key={f.y} className="floor-line" x1={f.x1} x2={f.x2} y1={f.y} y2={f.y} strokeWidth="0.9" />)}
          {[82, 318].map((x) => <line key={x} className="floor-line" x1={x} x2={x} y1={BASE} y2={BASE - STEP * 2} />)}
          {[-36, -12, 12, 36].map((x) => <line key={x} className="drawn" x1={200 + x} x2={200 + x} y1={BASE - STEP * 3} y2={TOP} strokeWidth="0.5" />)}
          <path className="drawn stroke-boat" strokeWidth="1.4" d={`M 352 ${BASE} V ${TOP} M 345 ${BASE} H 359 M 345 ${TOP} H 359`} />
          <path className="drawn" d="M 0 660 H 330 C 350 660 360 676 400 678" strokeWidth="1.6" />
          <g className="fill-foam stroke-none text-[21px]">
            <g transform="translate(338 352) rotate(-90)"><text className="note fill-boat" textAnchor="middle">135 metres</text></g>
            <text className="note" x="24" y={TOP + 7}>Floor 41</text>
            <text className="note" x="0" y={BASE - STEP * 3 - 10}>Podium</text>
            <text className="note" x="372" y="712">Sea</text>
          </g>
        </svg>
        <div className="grid gap-10">
          <h2 className="display d-lg">Balconies that ripple up the building</h2>
          <p className="lead text-mist">Each floor plate is a little wider or narrower than the one below. The balconies shade the glass at midday, and no two floors have quite the same edge to the sea.</p>
          <dl className="grid gap-6">
            {FACTS.map((f) => (
              <div key={f.label} className="grid grid-cols-[9.5rem_1fr] sm:grid-cols-[13rem_1fr] items-baseline gap-5 border-t border-foam/25 pt-5">
                <dt className="order-2 text-lg">{f.label}</dt>
                <dd className="display d-lg figures"><CountUp to={f.value} separator="," duration={1.6} /></dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
};

export default Elevation;
