import { useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'motion/react';
import { ChevronDown } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchProjectBySlug, clearSelectedProject } from '../store/projectSlice';
import { openEnquiryModal } from '../store/enquirySlice';
import { STATUS_LABELS } from '../data/site';
import Page, { PageHead } from '../Components/ui/Page';
import ImageLightbox from '../Components/ui/ImageLightbox';
import SlowNotice from '../Components/ui/SlowNotice';
import Reveal from '../Components/ui/Reveal';

const Fold = ({ title, open, children }) => (
  <details open={open} className="group border-t border-line last:border-b">
    <summary className="flex items-center justify-between gap-6 py-5 list-none [&::-webkit-details-marker]:hidden">
      <h3 className="display d-md">{title}</h3><ChevronDown className="shrink-0 transition-transform duration-300 group-open:rotate-180" />
    </summary>
    <div className="pb-6 max-w-[65ch] text-mute text-lg">{children}</div>
  </details>
);

const Hero = ({ project, onBrochure }) => {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], ['0%', '22%']);
  const scale = useTransform(scrollYProgress, [0, 1], [1.02, 1.14]);
  return (
    <header ref={ref} className="on-dark relative min-h-[88svh] flex items-end overflow-clip bg-ink text-foam">
      <motion.img src={project.heroImage} alt="" style={{ y, scale }} className="absolute inset-0 size-full object-cover object-[68%_center]" />
      <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(to_top,rgb(14_34_41/0.94),rgb(14_34_41/0.45)_45%,transparent_72%),linear-gradient(rgb(14_34_41/0.6),transparent_18%)]" />
      <div className="wrap relative pb-14 pt-40 grid gap-8 lg:grid-cols-[1.6fr_1fr] lg:items-end">
        <div className="grid gap-4">
          <h1 className="display d-xl">{project.name}</h1>
          <p className="lead">{project.location}. {STATUS_LABELS[project.status] || project.status}.</p>
        </div>
        <div className="flex flex-wrap gap-3 lg:justify-end">
          <button type="button" className="btn" onClick={onBrochure}>Request the brochure</button>
          {project.slug === 'nilaveen-sealine' && <Link to="/" className="btn btn-line">See it in 3D</Link>}
        </div>
      </div>
    </header>
  );
};

export const ProjectDetail = () => {
  const { slug } = useParams();
  const dispatch = useDispatch();
  const { selectedProject: project, selectedLoading: loading, selectedError: error } = useSelector((state) => state.projects);

  useEffect(() => {
    dispatch(fetchProjectBySlug(slug));
    return () => { dispatch(clearSelectedProject()); };
  }, [dispatch, slug]);

  if (error) {
    return (
      <Page title={error.notFound ? 'Project not found' : 'Project did not load'} description="Nilaveen Estates project" className="bg-ink">
        <PageHead title={error.notFound ? 'We could not find this project' : 'This project did not load'}>
          <p className="mb-6">{error.notFound ? 'It may have been moved or removed.' : 'The server did not answer.'}</p>
          {error.notFound ? <Link to="/projects" className="btn">See all projects</Link> : <button type="button" className="btn" onClick={() => dispatch(fetchProjectBySlug(slug))}>Try again</button>}
        </PageHead>
      </Page>
    );
  }
  if (loading || !project) {
    return <Page title="Loading project" description="Nilaveen Estates project" className="bg-ink"><PageHead title="Loading project…"><SlowNotice /></PageHead></Page>;
  }

  const { name, location, price, bhkTypes, sizeRange, totalUnits, landArea, floors, heroImage, images, overview, amenities, specifications, nearbyPlaces, faqs, videoUrl } = project;
  const facts = [['Price', price], ['Options', bhkTypes?.join(', ')], ['Size', sizeRange], ['Floors', floors], ['Units', totalUnits?.toLocaleString('en-IN')], ['Land', landArea]].filter(([, value]) => value);
  const photos = [...new Set([heroImage, ...(images?.exterior || []), ...(images?.interior || []), ...(images?.siteProgress || [])].filter(Boolean))];

  return (
    <Page title={name} description={`${name} in ${location}. ${bhkTypes?.join(', ') || ''} from ${price}. Sample data for a portfolio demo.`}>
      <Hero project={project} onBrochure={() => dispatch(openEnquiryModal(name))} />

      <dl className="wrap grid grid-cols-2 md:grid-cols-3 gap-x-8 border-b border-line">
        {facts.map(([label, value]) => <div key={label} className="py-6 border-b border-line md:[&:nth-last-child(-n+3)]:border-0 max-md:[&:nth-last-child(-n+2)]:border-0"><dt className="text-mute">{label}</dt><dd className="display d-md figures">{value}</dd></div>)}
      </dl>

      {overview?.length > 0 && (
        <section className="band">
          <div className="wrap grid gap-10 lg:grid-cols-[1fr_1.4fr]">
            <h2 className="display d-lg">What you get here</h2>
            <ul className="grid gap-5">{overview.map((line, i) => <li key={line}><Reveal delay={i * 0.05}><p className="text-xl md:text-2xl leading-snug border-t border-line pt-5">{line}</p></Reveal></li>)}</ul>
          </div>
        </section>
      )}

      <section className="wrap pb-[clamp(4.5rem,10vw,9rem)]"><h2 className="sr-only">Photos</h2><ImageLightbox images={photos} name={name} /></section>

      {(amenities?.length > 0 || nearbyPlaces?.length > 0) && (
        <section className="on-dark band bg-deep text-foam">
          <div className="wrap grid gap-14 lg:grid-cols-[1.4fr_1fr]">
            {amenities?.length > 0 && <div className="grid gap-8 content-start"><h2 className="display d-lg">Shared spaces</h2><ul className="grid sm:grid-cols-2 gap-x-8">{amenities.map((a) => <li key={a} className="py-3 border-t border-foam/25 text-lg">{a}</li>)}</ul></div>}
            {nearbyPlaces?.length > 0 && <div className="grid gap-8 content-start"><h2 className="display d-lg">Close by</h2><ul>{nearbyPlaces.map((p) => <li key={p.name} className="py-3 border-t border-foam/25 text-lg flex justify-between gap-6"><span>{p.name}</span><span className="figures whitespace-nowrap">{p.distance}</span></li>)}</ul></div>}
          </div>
        </section>
      )}

      {videoUrl && (
        <section className="band"><div className="wrap grid gap-8"><h2 className="display d-lg">Walk through it</h2><iframe src={videoUrl} title={`${name} walkthrough`} loading="lazy" allow="encrypted-media; picture-in-picture" allowFullScreen className="w-full aspect-video rounded" /></div></section>
      )}

      {(specifications?.length > 0 || faqs?.length > 0) && (
        <section className="band">
          <div className="wrap grid gap-16 lg:grid-cols-2">
            {specifications?.length > 0 && <div className="grid gap-8 content-start"><h2 className="display d-lg">How it is built</h2><div>{specifications.map((s, i) => <Fold key={s.category} title={s.category} open={i === 0}><ul className="grid gap-2">{s.points.map((p) => <li key={p}>{p}</li>)}</ul></Fold>)}</div></div>}
            {faqs?.length > 0 && <div className="grid gap-8 content-start"><h2 className="display d-lg">Questions</h2><div>{faqs.map((f, i) => <Fold key={f.question} title={f.question} open={i === 0}><p>{f.answer}</p></Fold>)}</div></div>}
          </div>
        </section>
      )}
    </Page>
  );
};

export default ProjectDetail;
