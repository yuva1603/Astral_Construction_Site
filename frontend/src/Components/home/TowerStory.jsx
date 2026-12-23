import { useCallback, useEffect, useRef, useState } from 'react';
import { useScroll, useMotionValueEvent, useReducedMotion, motion } from 'motion/react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import Magnet from '../reactbits/Magnet';
import LiveStatus from '../ui/LiveStatus';
import FloorPicker from './FloorPicker';
import { sunPosition, chennaiMinutes, dateAtChennaiMinutes, formatMinutes } from '../../scene/sun';
import { horizonKm, FLOORS } from '../../scene/tower-data';

const COMPASS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
const STEPS = 4;

const Panel = ({ active, className = '', children }) => (
  <motion.div inert={!active} initial={false} animate={{ opacity: active ? 1 : 0, y: active ? 0 : 28 }} transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
    className={`absolute inset-x-0 bottom-44 md:bottom-36 lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2 ${className}`}>
    <div className="wrap"><div className="max-w-[44rem] grid gap-[clamp(0.75rem,2.6svh,1.25rem)]">{children}</div></div>
  </motion.div>
);

const LiveBar = ({ minutes, setMinutes, now }) => {
  const weather = useSelector((state) => state.live.weather);
  const shown = minutes ?? now;
  return (
    <div className="absolute inset-x-0 bottom-0 bg-ink/90 text-foam">
      <div className="wrap py-3 grid gap-x-10 gap-y-1 md:grid-cols-[auto_1fr_auto] md:items-center">
        <p className="flex flex-wrap gap-x-5 gap-y-1">
          <LiveStatus />
          {weather ? <span>Chennai {Math.round(weather.temperature)}°C, wind {Math.round(weather.wind)} km/h from the {COMPASS[Math.round(weather.windFrom / 45) % 8]}, {weather.cloud}% cloud</span> : <span>Chennai weather loading</span>}
        </p>
        <label className="flex items-center gap-4">
          <span className="whitespace-nowrap figures">{minutes === null ? 'Now' : 'Set to'} {formatMinutes(shown)}</span>
          <input type="range" className="slider" min="0" max="1435" step="5" value={shown - (shown % 5)} onChange={(e) => setMinutes(Number(e.target.value))} aria-label="Time of day in Chennai" aria-valuetext={formatMinutes(shown)} />
        </label>
        <button type="button" onClick={() => setMinutes(null)} disabled={minutes === null} className="hidden md:block min-h-11 underline underline-offset-4 disabled:opacity-50 disabled:no-underline">Back to now</button>
      </div>
    </div>
  );
};

export const TowerStory = () => {
  const section = useRef(null); const holder = useRef(null); const canvas = useRef(null); const scene = useRef(null);
  const reducedMotion = useReducedMotion();
  const [state, setState] = useState('loading');
  const [step, setStep] = useState(0);
  const [now, setNow] = useState(() => chennaiMinutes());
  const [minutes, setMinutes] = useState(null); // null follows the real clock
  const [floor, setFloor] = useState(22);
  const [hovered, setHovered] = useState(null);
  const weather = useSelector((s) => s.live.weather);
  const holds = useSelector((s) => s.live.holds);
  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end end'] });

  const follow = useCallback((p) => {
    scene.current?.setProgress(p);
    setStep(Math.round(p * (STEPS - 1)));
  }, []);
  useMotionValueEvent(scrollYProgress, 'change', follow);

  useEffect(() => {
    let live = true; const cleanups = [];
    import('../../scene/TowerScene').then(({ TowerScene }) => {
      if (!live) return;
      const s = new TowerScene(canvas.current, { reducedMotion, onHover: setHovered, onPick: setFloor });
      scene.current = s;
      const resize = new ResizeObserver(([entry]) => s.resize(entry.contentRect.width, entry.contentRect.height));
      resize.observe(holder.current);
      let visible = true;
      const update = () => (visible && !document.hidden ? s.start() : s.stop());
      const watch = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); });
      watch.observe(holder.current); document.addEventListener('visibilitychange', update);
      cleanups.push(() => { resize.disconnect(); watch.disconnect(); document.removeEventListener('visibilitychange', update); s.dispose(); scene.current = null; });
      follow(scrollYProgress.get());
      setState('ready');
    }).catch((error) => { console.error('3D view could not start', error); if (live) setState('failed'); });
    return () => { live = false; cleanups.forEach((fn) => fn()); };
  }, [reducedMotion, follow, scrollYProgress]);

  useEffect(() => { const timer = setInterval(() => setNow(chennaiMinutes()), 20000); return () => clearInterval(timer); }, []);
  useEffect(() => {
    if (state !== 'ready') return;
    if (weather) scene.current.setWeather(weather);
    scene.current.setSun(sunPosition(dateAtChennaiMinutes(minutes ?? now)));
  }, [state, weather, minutes, now]);
  useEffect(() => { if (state === 'ready') scene.current.setHolds(Object.keys(holds).map(Number)); }, [state, holds]);
  useEffect(() => { if (state === 'ready') scene.current.setFocus(floor); }, [state, floor]);
  useEffect(() => {
    if (state !== 'ready') return;
    scene.current.setPickable(step === 2);
    scene.current.setSelected(step === 2 ? hovered ?? floor : null);
  }, [state, step, hovered, floor]);

  const goToFloors = () => {
    const el = section.current;
    window.scrollTo({ top: el.offsetTop + (el.offsetHeight - window.innerHeight) * (2 / 3), behavior: reducedMotion ? 'instant' : 'smooth' });
  };

  return (
    <section id="tower" ref={section} className="on-dark relative h-[480svh] bg-ink text-foam">
      <div ref={holder} className="sticky top-0 h-svh overflow-clip bg-[linear-gradient(#163843,#4a7f88_62%,#0e2229)]">
        {state === 'failed' && <img src="/images/sealine-dusk.webp" alt="" className="absolute inset-0 size-full object-cover" />}
        <canvas ref={canvas} aria-label="3D view of the Nilaveen Sealine tower on the Chennai shore" role="img" className={`absolute inset-0 size-full transition-opacity duration-1000 ${state === 'ready' ? 'opacity-100' : 'opacity-0'}`} />
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none bg-[linear-gradient(to_top,rgb(14_34_41/0.92)_12%,rgb(14_34_41/0.55)_45%,transparent_70%),linear-gradient(rgb(14_34_41/0.6),transparent_16%)] lg:bg-[linear-gradient(to_right,rgb(14_34_41/0.88),rgb(14_34_41/0.64)_34%,transparent_62%),linear-gradient(rgb(14_34_41/0.8),rgb(14_34_41/0.45)_9%,transparent_20%)]" />

        <div className="absolute inset-0 pointer-events-none [&_:is(a,button,input,label)]:pointer-events-auto">
          <Panel active={step === 0}>
            <h1 className="display d-xl">Wake up above the Bay of Bengal</h1>
            <p className="lead">Nilaveen Sealine is a 41-floor tower on the East Coast Road. The light, clouds and wind in this view follow Chennai&apos;s real sky, minute by minute.</p>
            <div className="flex flex-wrap gap-3">
              <Magnet padding={60} magnetStrength={6}><button type="button" className="btn" onClick={goToFloors}>Choose a floor</button></Magnet>
              <Link to="/projects" className="btn btn-line">See all projects</Link>
            </div>
          </Panel>
          <Panel active={step === 1}>
            <h2 className="display d-xl">Out of the lobby, onto the sand</h2>
            <p className="lead">The tower stands between the backwater and the beach, behind a line of coconut palms. Fishing boats still leave from this shore before sunrise.</p>
          </Panel>
          <Panel active={step === 2}>
            <FloorPicker floor={hovered ?? floor} setFloor={(f) => { setHovered(null); setFloor(f); }} />
          </Panel>
          <Panel active={step === 3}>
            <h2 className="display d-xl">{Math.round(horizonKm(FLOORS))} kilometres of open water</h2>
            <p className="lead">That is how far away the horizon is from floor 41. Move the time below to see it at sunrise, when the sun comes straight up out of the sea.</p>
            <div><button type="button" className="btn" onClick={() => setMinutes(400)}>Show me sunrise</button></div>
          </Panel>
          <LiveBar minutes={minutes} setMinutes={setMinutes} now={now} />
        </div>
      </div>
    </section>
  );
};

export default TowerStory;
