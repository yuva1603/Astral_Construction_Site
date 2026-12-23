import { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { fetchProjects } from '../store/projectSlice';
import { STATUS_LABELS, TYPE_LABELS } from '../data/site';
import Page, { PageHead } from '../Components/ui/Page';
import ProjectCard from '../Components/ui/ProjectCard';
import SlowNotice from '../Components/ui/SlowNotice';

const Filter = ({ label, name, value, options, onChange }) => (
  <fieldset className="flex flex-wrap gap-x-2 gap-y-2 items-center">
    <legend className="sr-only">{label}</legend>
    {[['all', `All ${label}`], ...Object.entries(options)].map(([key, text]) => (
      <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(name, key)}
        className={`min-h-11 px-4 rounded border transition-colors font-medium ${value === key ? 'bg-ink text-foam border-ink' : 'border-line hover:border-ink'}`}>{text}</button>
    ))}
  </fieldset>
);

export const Projects = () => {
  const dispatch = useDispatch();
  const { items, loading, loaded, error } = useSelector((state) => state.projects);
  const [searchParams, setSearchParams] = useSearchParams();
  const type = searchParams.get('type') || 'all';
  const status = searchParams.get('status') || 'all';

  useEffect(() => { dispatch(fetchProjects({ type, status })); }, [dispatch, type, status]);

  const setFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value === 'all') next.delete(key);
    else next.set(key, value);
    setSearchParams(next, { replace: true, preventScrollReset: true });
  };

  // Live changes can add a project that does not match the filters
  const shown = items.filter((p) => (type === 'all' || p.type === type) && (status === 'all' || p.status === status));

  return (
    <Page title="Projects" description="Homes, offices and plots around Chennai from Nilaveen Estates, a fictional portfolio demo.">
      <PageHead title="Eight places to live and work around Chennai"><p>Towers by the sea, courtyards in the city and plots along the highway. This list updates by itself when a project changes.</p></PageHead>
      <div className="wrap py-12 md:py-16 grid gap-10">
        <div className="flex flex-wrap gap-x-10 gap-y-4 justify-between">
          <Filter label="types" name="type" value={type} options={TYPE_LABELS} onChange={setFilter} />
          <Filter label="stages" name="status" value={status} options={STATUS_LABELS} onChange={setFilter} />
        </div>
        {loading || (!loaded && !error) ? (
          <div aria-busy="true">
            <SlowNotice />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[1, 2, 3, 4, 5, 6].map((n) => <div key={n} className="h-[27rem] rounded-md bg-ink/8 animate-pulse" />)}</div>
          </div>
        ) : error ? (
          <div role="alert" className="grid gap-4 justify-items-start py-10">
            <h2 className="display d-lg">The projects did not load</h2>
            <p className="lead">The server did not answer.</p>
            <button type="button" className="btn" onClick={() => dispatch(fetchProjects({ type, status }))}>Try again</button>
          </div>
        ) : shown.length === 0 ? (
          <div className="grid gap-4 justify-items-start py-10">
            <h2 className="display d-lg">No project matches both filters</h2>
            <button type="button" className="btn" onClick={() => setSearchParams({}, { replace: true, preventScrollReset: true })}>Show all projects</button>
          </div>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence mode="popLayout">
              {shown.map((p, i) => (
                <motion.li key={p._id} layout initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.5, delay: Math.min(i, 6) * 0.05 }}><ProjectCard project={p} /></motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </div>
    </Page>
  );
};

export default Projects;
