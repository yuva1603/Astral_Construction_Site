import { useRef } from 'react';
import { motion, useScroll } from 'motion/react';
import Page, { PageHead } from '../Components/ui/Page';
import Reveal from '../Components/ui/Reveal';

const TIMELINE = [
  { year: '1996', title: 'The first building', text: 'K. Selvan starts Nilaveen with one small apartment block and a rule: hand over the keys only when you would move in yourself.' },
  { year: '2005', title: 'Down the IT corridor', text: 'As offices open along Old Mahabalipuram Road, Nilaveen builds homes within reach of them.' },
  { year: '2015', title: 'Arun and Meera take over', text: 'The second generation brings engineering in-house and begins checking every home against a written list before handover.' },
  { year: '2026', title: 'Nilaveen Sealine', text: 'Work begins on 41 floors beside the Bay of Bengal, the tallest building the company has tried.' }
];

const PEOPLE = [
  { name: 'Arun Selvan', role: 'Managing partner', text: 'Chooses the land and the price. Arun walks each site in the monsoon before buying, because that is when you see where the water goes.' },
  { name: 'Meera Selvan', role: 'Head of engineering', text: 'Signs off the structure and the handover list. Meera drew the wave in the Sealine balconies.' }
];

const BUILD = [
  ['Three.js', 'draws the tower, sea, sky and town from code. No 3D model is downloaded.'],
  ['STOMP over WebSocket', 'sends floor holds, project changes and admin leads to open browsers.'],
  ['HTTP', 'loads projects, and brings in real Chennai weather and real exchange rates.'],
  ['Redux Toolkit', 'keeps the live data in one place for every page.'],
  ['Motion, Anime.js and React Bits', 'handle page changes, the line drawing and the small touches.'],
  ['Express and MongoDB', 'run the API, with sign-in and rate limits.']
];

export const About = () => {
  const list = useRef(null);
  const { scrollYProgress } = useScroll({ target: list, offset: ['start 70%', 'end 60%'] });
  return (
    <Page title="About" description="The fictional story behind Nilaveen Estates, and how this portfolio demo is built.">
      <PageHead title="A family that builds by the sea"><p>Nilaveen is a made-up company. This is its story, followed by how the real website works.</p></PageHead>

      <section className="band">
        <div className="wrap grid gap-12 lg:grid-cols-[1fr_1.5fr]">
          <h2 className="display d-lg lg:sticky lg:top-32 self-start">Thirty years, one coast</h2>
          <ol ref={list} className="relative grid gap-14 pl-8 md:pl-12">
            <span aria-hidden="true" className="absolute left-0 inset-y-0 w-0.5 bg-line" />
            <motion.span aria-hidden="true" className="absolute left-0 inset-y-0 w-0.5 bg-boat origin-top" style={{ scaleY: scrollYProgress }} />
            {TIMELINE.map((t) => <li key={t.year}><Reveal className="grid gap-2"><p className="display d-lg figures text-sea">{t.year}</p><h3 className="display d-md">{t.title}</h3><p className="lead text-mute">{t.text}</p></Reveal></li>)}
          </ol>
        </div>
      </section>

      <section className="on-dark band bg-deep text-foam">
        <div className="wrap grid gap-12 md:grid-cols-2">
          {PEOPLE.map((p) => <Reveal key={p.name} className="grid gap-3 content-start"><h2 className="display d-lg">{p.name}</h2><p className="font-semibold text-lg">{p.role}</p><p className="lead text-mist">{p.text}</p></Reveal>)}
        </div>
      </section>

      <section className="band">
        <div className="wrap grid gap-12 lg:grid-cols-[1fr_1.5fr]">
          <h2 className="display d-lg self-start">How this website works</h2>
          <dl>{BUILD.map(([name, text]) => <div key={name} className="grid gap-x-8 gap-y-1 sm:grid-cols-[15rem_1fr] py-5 border-t border-line"><dt className="display d-md">{name}</dt><dd className="text-lg text-mute">{text}</dd></div>)}</dl>
        </div>
      </section>
    </Page>
  );
};

export default About;
