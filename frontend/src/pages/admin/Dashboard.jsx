import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'motion/react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, LabelList, ResponsiveContainer } from 'recharts';
import { API_URL } from '../../lib/api';
import { openLive } from '../../live/stomp';
import { STATUS_LABELS, TYPE_LABELS } from '../../data/site';
import Page from '../../Components/ui/Page';
import LiveStatus from '../../Components/ui/LiveStatus';

const TOKEN = 'nilaveen_admin_token';
const LEAD_STATUS = { new: 'New', contacted: 'Contacted', converted: 'Sold' };
const EMPTY = { name: '', type: 'residential', status: 'ongoing', location: '', price: '', bhkTypes: '', sizeRange: '' };

const upsert = (list, item) => (list.some((x) => x._id === item._id) ? list.map((x) => (x._id === item._id ? item : x)) : [item, ...list]);

const Login = ({ onLogin }) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true); setError('');
    try {
      const { data } = await axios.post(`${API_URL}/auth/login`, { username: form.get('username'), password: form.get('password') });
      onLogin(data.token);
    } catch (err) {
      setError(err.response?.data?.message || 'The server did not answer. Try again in a minute.');
      setBusy(false);
    }
  };

  return (
    <Page title="Admin sign in" description="Admin sign in" className="bg-ink text-foam on-dark">
      <div className="hero wrap grid gap-10 pt-40 pb-24 max-w-xl">
        <h1 className="display d-lg">Admin sign in</h1>
        <form onSubmit={submit} className="grid gap-5">
          <label className="field">Username<input name="username" type="text" autoComplete="username" required /></label>
          <label className="field">Password<input name="password" type="password" autoComplete="current-password" required /></label>
          {error && <p role="alert" className="text-[#ffb59a] font-semibold">{error}</p>}
          <button type="submit" className="btn justify-self-start" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        </form>
      </div>
    </Page>
  );
};

const Leads = ({ leads, setStatus }) => (leads.length === 0 ? <p className="lead py-10">No enquiries yet. New ones appear here as they are sent.</p> : (
  <ul className="grid">
    <AnimatePresence initial={false}>
      {leads.map((lead) => (
        <motion.li key={lead._id} layout initial={{ opacity: 0, backgroundColor: '#ffd9c7' }} animate={{ opacity: 1, backgroundColor: '#edf3f100' }} transition={{ duration: 1.2 }}
          className="grid gap-x-8 gap-y-2 py-5 border-t border-line md:grid-cols-[1.1fr_1.3fr_1.6fr_auto] md:items-start">
          <div><p className="font-semibold text-lg">{lead.name}</p><p className="text-mute">{lead.city || 'No city given'}</p></div>
          <div className="break-words"><p>{lead.phone}</p><p>{lead.email}</p></div>
          <div className="break-words"><p className="font-semibold">{lead.projectInterested}</p>{lead.message && <p className="text-mute">{lead.message}</p>}</div>
          <label className="field"><span className="sr-only">Status of {lead.name}</span>
            <select value={lead.status} onChange={(e) => setStatus(lead._id, e.target.value)}>{Object.entries(LEAD_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          </label>
        </motion.li>
      ))}
    </AnimatePresence>
  </ul>
));

const ProjectsAdmin = ({ projects, addProject, removeProject }) => {
  const [form, setForm] = useState(null);
  const [asking, setAsking] = useState(null);
  const set = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });
  const submit = async (e) => { e.preventDefault(); if (await addProject(form)) setForm(null); };

  return (
    <div className="grid gap-8">
      {form ? (
        <form onSubmit={submit} className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <label className="field">Name<input required {...set('name')} /></label>
          <label className="field">Location<input required {...set('location')} /></label>
          <label className="field">Price<input required placeholder="1.2 Cr Onwards" {...set('price')} /></label>
          <label className="field">Type<select {...set('type')}>{Object.entries(TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label className="field">Stage<select {...set('status')}>{Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label className="field">Options, separated by commas<input placeholder="2 BHK, 3 BHK" {...set('bhkTypes')} /></label>
          <label className="field">Size<input placeholder="1,112 – 1,584 sqft" {...set('sizeRange')} /></label>
          <div className="flex gap-3 items-end sm:col-span-2"><button type="submit" className="btn">Add project</button><button type="button" className="btn btn-line" onClick={() => setForm(null)}>Cancel</button></div>
        </form>
      ) : <button type="button" className="btn justify-self-start" onClick={() => setForm(EMPTY)}>Add a project</button>}
      <ul>
        {projects.map((p) => (
          <li key={p._id} className="grid gap-x-8 gap-y-2 py-5 border-t border-line md:grid-cols-[1.4fr_1.4fr_1fr_1fr_auto] md:items-center">
            <p className="font-semibold text-lg">{p.name}</p><p>{p.location}</p><p>{p.price}</p><p>{STATUS_LABELS[p.status]}</p>
            {asking === p._id ? (
              <div className="flex gap-3"><button type="button" className="btn" onClick={() => { setAsking(null); removeProject(p); }}>Delete for good</button><button type="button" className="btn btn-line" onClick={() => setAsking(null)}>Keep</button></div>
            ) : <button type="button" className="btn btn-line" onClick={() => setAsking(p._id)} aria-label={`Delete ${p.name}`}>Delete</button>}
          </li>
        ))}
      </ul>
    </div>
  );
};

const Interest = ({ leads }) => {
  const counts = {};
  leads.forEach((l) => { counts[l.projectInterested] = (counts[l.projectInterested] || 0) + 1; });
  const data = Object.entries(counts).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
  if (!data.length) return <p className="lead py-10">There is nothing to count until the first enquiry arrives.</p>;
  return (
    <figure className="grid gap-5 max-w-4xl">
      <figcaption className="display d-md">Enquiries for each project</figcaption>
      <div style={{ height: data.length * 48 + 10 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ left: 0, right: 40 }}>
            <XAxis type="number" hide /><YAxis type="category" dataKey="name" width={190} tickLine={false} axisLine={false} tick={{ fill: '#0e2229', fontSize: 15 }} />
            <Tooltip cursor={{ fill: '#0e22290d' }} formatter={(v) => [v, 'Enquiries']} />
            <Bar dataKey="count" fill="#1f6b76" barSize={20} radius={[0, 4, 4, 0]}><LabelList dataKey="count" position="right" fill="#0e2229" fontSize={15} /></Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
};

const Console = ({ token, onLogout }) => {
  const [leads, setLeads] = useState([]);
  const [projects, setProjects] = useState([]);
  const [state, setState] = useState('loading');
  const [connection, setConnection] = useState('connecting');
  const [tab, setTab] = useState('Enquiries');
  const [auth] = useState(() => ({ headers: { Authorization: `Bearer ${token}` } }));

  const load = useCallback(async () => {
    try {
      const [l, p] = await Promise.all([axios.get(`${API_URL}/enquiries`, auth), axios.get(`${API_URL}/projects`)]);
      setLeads(l.data); setProjects(p.data); setState('ready');
    } catch (err) {
      if (err.response?.status === 401) { toast.error('Your session has ended. Please sign in again.'); onLogout(); } else setState((s) => (s === 'ready' ? s : 'failed'));
    }
  }, [auth, onLogout]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state changes only after the request finishes
    load();
    return openLive({
      token,
      topics: {
        '/topic/leads': (lead) => setLeads((list) => {
          if (!list.some((x) => x._id === lead._id)) toast.success(`New enquiry from ${lead.name}`, { id: lead._id });
          return upsert(list, lead);
        }),
        '/topic/projects': (c) => setProjects((list) => (c.type === 'deleted' ? list.filter((p) => p._id !== c.id) : upsert(list, c.project)))
      },
      onStatus: setConnection,
      onReady: load
    });
  }, [load, token]);

  const run = async (request, failure) => {
    try { return (await request()).data; } catch (err) {
      if (err.response?.status === 401) { toast.error('Your session has ended. Please sign in again.'); onLogout(); } else toast.error(err.response?.data?.message || failure);
      return null;
    }
  };
  const setStatus = async (id, status) => {
    const saved = await run(() => axios.put(`${API_URL}/enquiries/${id}/status`, { status }, auth), 'The status was not saved.');
    if (saved) setLeads((list) => list.map((l) => (l._id === id ? { ...l, status } : l)));
  };
  const addProject = async (form) => {
    const saved = await run(() => axios.post(`${API_URL}/projects`, { ...form, bhkTypes: form.bhkTypes.split(',').map((s) => s.trim()).filter(Boolean) }, auth), 'The project was not added.');
    if (saved) { setProjects((list) => upsert(list, saved)); toast.success(`${saved.name} added`); }
    return Boolean(saved);
  };
  const removeProject = async (project) => {
    if (await run(() => axios.delete(`${API_URL}/projects/${project._id}`, auth), 'The project was not deleted.')) {
      setProjects((list) => list.filter((p) => p._id !== project._id)); toast.success(`${project.name} deleted`);
    }
  };

  return (
    <Page title="Admin" description="Admin">
      <header className="on-dark bg-ink text-foam pt-32 pb-12">
        <div className="wrap grid gap-8">
          <div className="flex flex-wrap items-end justify-between gap-5"><h1 className="display d-lg">Enquiries and projects</h1><div className="flex items-center gap-6"><LiveStatus status={connection} /><button type="button" className="btn btn-line" onClick={onLogout}>Sign out</button></div></div>
          <dl className="flex flex-wrap gap-x-14 gap-y-4">{Object.entries(LEAD_STATUS).map(([k, v]) => <div key={k}><dt className="text-mist">{v}</dt><dd className="display d-lg figures">{leads.filter((l) => l.status === k).length}</dd></div>)}</dl>
        </div>
      </header>
      <div className="wrap py-10 grid gap-8">
        <div className="flex flex-wrap gap-2">{['Enquiries', 'Projects', 'Interest'].map((t) => <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)} className={`min-h-11 px-4 rounded border font-medium transition-colors ${tab === t ? 'bg-ink text-foam border-ink' : 'border-line hover:border-ink'}`}>{t}</button>)}</div>
        {state === 'loading' && <p role="status" className="lead">Loading…</p>}
        {state === 'failed' && <div role="alert" className="grid gap-4 justify-items-start"><p className="lead">The dashboard did not load.</p><button type="button" className="btn" onClick={load}>Try again</button></div>}
        {state === 'ready' && tab === 'Enquiries' && <Leads leads={leads} setStatus={setStatus} />}
        {state === 'ready' && tab === 'Projects' && <ProjectsAdmin projects={projects} addProject={addProject} removeProject={removeProject} />}
        {state === 'ready' && tab === 'Interest' && <Interest leads={leads} />}
      </div>
    </Page>
  );
};

export const Dashboard = () => {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN));
  const login = (value) => { localStorage.setItem(TOKEN, value); setToken(value); };
  const logout = useCallback(() => { localStorage.removeItem(TOKEN); setToken(null); }, []);
  return token ? <Console key={token} token={token} onLogout={logout} /> : <Login onLogin={login} />;
};

export default Dashboard;
