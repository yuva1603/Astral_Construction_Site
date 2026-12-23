import { Link } from 'react-router-dom';
import { DEMO_NOTICE, STARTER_PROJECTS } from '../../data/site';
import LiveStatus from '../ui/LiveStatus';

export const Footer = () => (
  <footer className="on-dark bg-ink text-foam overflow-clip">
    <div className="wrap pt-20 pb-10 grid gap-12 md:grid-cols-[1.6fr_1fr_1fr]">
      <div className="grid gap-4 content-start">
        <p className="lead">{DEMO_NOTICE} The people, prices and projects here are sample data. The weather, exchange rate and floor holds are real and live.</p>
        <p className="text-mist"><LiveStatus /> connection to the floor board</p>
      </div>
      <nav aria-label="Projects" className="grid gap-2 content-start">
        {STARTER_PROJECTS.map((p) => <Link key={p.slug} to={`/project/${p.slug}`} className="py-1 hover:text-boat transition-colors">{p.name}</Link>)}
      </nav>
      <div className="grid gap-2 content-start text-mist">
        <p>Chennai, Tamil Nadu</p>
        <p>hello@nilaveen.example</p>
        <a className="py-1 text-foam underline underline-offset-4 hover:text-boat" href="https://github.com/yuva1603/Astral_Construction_Site">Source code on GitHub</a>
        <p className="text-[0.95rem]">Weather by <a className="underline" href="https://open-meteo.com/">Open-Meteo</a>, rates by <a className="underline" href="https://frankfurter.dev/">Frankfurter</a></p>
      </div>
    </div>
    <p aria-hidden="true" className="display text-center text-[19.5vw] leading-[0.72] text-deep select-none translate-y-[0.1em]">Nilaveen</p>
  </footer>
);

export default Footer;
