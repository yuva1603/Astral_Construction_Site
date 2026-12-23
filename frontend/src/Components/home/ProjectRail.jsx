import { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform, useSpring } from 'motion/react';
import { Link } from 'react-router-dom';
import ProjectCard from '../ui/ProjectCard';

// On wide screens, scrolling down moves the projects sideways. On phones it is a normal swipe list.
export const ProjectRail = ({ projects }) => {
  const section = useRef(null); const track = useRef(null);
  const [travel, setTravel] = useState(0);
  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end end'] });
  const x = useSpring(useTransform(scrollYProgress, [0, 1], [0, -travel]), { stiffness: 260, damping: 45 });

  useEffect(() => {
    const measure = () => setTravel(window.innerWidth >= 1024 ? Math.max(0, track.current.scrollWidth - document.documentElement.clientWidth) : 0);
    const observer = new ResizeObserver(measure); observer.observe(track.current); window.addEventListener('resize', measure);
    return () => { observer.disconnect(); window.removeEventListener('resize', measure); };
  }, [projects.length]);

  // Tabbing to a card that is off screen scrolls the page to it
  const onFocus = (e) => {
    const card = e.target.closest('[data-card]');
    if (!card || !travel || !e.target.matches(':focus-visible')) return;
    window.scrollTo({ top: section.current.offsetTop + Math.min(travel, Math.max(0, card.offsetLeft - 80)), behavior: 'instant' });
  };

  return (
    <section ref={section} className="relative" style={{ height: travel ? `calc(100svh + ${travel}px)` : undefined }}>
      <div className="lg:sticky lg:top-0 lg:min-h-svh flex flex-col justify-center gap-[clamp(1.5rem,4svh,2.5rem)] overflow-x-auto lg:overflow-clip py-20 lg:pt-24 lg:pb-8 snap-x snap-mandatory lg:snap-none">
        <div className="wrap sticky left-0 flex flex-wrap items-end justify-between gap-6">
          <h2 className="display d-lg max-w-[13em]">From sea-view homes to plots by the highway</h2>
          <Link to="/projects" className="btn btn-line">All projects</Link>
        </div>
        <motion.div ref={track} style={{ x }} onFocus={onFocus} className="flex w-max gap-5 px-[clamp(1.25rem,4vw,3rem)] 2xl:pl-[calc((100vw-84rem)/2+3rem)]">
          {projects.map((p) => <div key={p._id} data-card className="w-[min(80vw,26rem)] lg:w-[clamp(18rem,50svh,27rem)] snap-center"><ProjectCard project={p} /></div>)}
        </motion.div>
      </div>
    </section>
  );
};

export default ProjectRail;
