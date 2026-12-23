import { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from 'recharts';
import { useDispatch, useSelector } from 'react-redux';
import { fetchRates } from '../store/liveSlice';
import Page, { PageHead } from '../Components/ui/Page';
import EnquiryForm from '../Components/ui/EnquiryForm';

const day = (date, options = { day: 'numeric', month: 'short', year: 'numeric' }) => new Date(`${date}T00:00:00Z`).toLocaleDateString('en-IN', { ...options, timeZone: 'UTC' });
const rupees = (value) => (value >= 1e7 ? `₹${(value / 1e7).toFixed(2)} crore` : `₹${(value / 1e5).toFixed(1)} lakh`);

const RULES = [
  { q: 'Can I buy a home in India from abroad?', a: 'Non-resident Indians can generally buy homes and offices without asking the Reserve Bank of India first. Farm land, plantations and farmhouses are not included.' },
  { q: 'How do I pay?', a: 'Pay by bank transfer from abroad or from an NRE, NRO or FCNR account. Foreign cash is not allowed.' },
  { q: 'Can I take the money out when I sell?', a: 'Usually yes, within limits. For homes it covers up to two properties, and taxes must be settled first.' }
];

const Tip = ({ active, payload }) => (active && payload?.length ? (
  <div className="bg-ink text-foam rounded px-3 py-2"><p className="figures font-semibold">₹{payload[0].value.toFixed(2)}</p><p>{day(payload[0].payload.date)}</p></div>
) : null);

export const NRI = () => {
  const dispatch = useDispatch();
  const { rates, ratesStatus } = useSelector((state) => state.live);
  const [budget, setBudget] = useState(150000);
  useEffect(() => { dispatch(fetchRates()); }, [dispatch]);

  const latest = rates.at(-1); const first = rates[0];
  const change = latest ? budget * (latest.inr - first.inr) : 0;
  // One row per month for the table
  const monthly = rates.filter((r, i) => r.date.slice(0, 7) !== rates[i + 1]?.date.slice(0, 7));

  return (
    <Page title="Buying from abroad" description="See what your dollar budget buys in Chennai at today's exchange rate, with a year of real rates.">
      <PageHead title="What your dollars buy in Chennai"><p>Real exchange rates, updated every working day.</p></PageHead>

      <section className="on-dark bg-ink text-foam pb-[clamp(4.5rem,10vw,9rem)]">
        <div className="wrap">
          {latest ? (
            <div className="grid gap-14 lg:grid-cols-[1fr_1.35fr] lg:items-end">
              <div className="grid gap-6">
                <label className="grid gap-1 text-lg">Your budget
                  <span className="display d-lg figures">${budget.toLocaleString('en-US')}</span>
                  <input type="range" className="slider" min="25000" max="1000000" step="5000" value={budget} onChange={(e) => setBudget(Number(e.target.value))} aria-valuetext={`${budget.toLocaleString('en-US')} US dollars`} />
                </label>
                <p aria-live="polite"><span className="display d-xl figures text-boat">{rupees(budget * latest.inr)}</span></p>
                <p className="lead text-mist">That is {rupees(Math.abs(change))} {change >= 0 ? 'more' : 'less'} than the same dollars bought on {day(first.date)}. Banks add their own charges, so you will receive a little less.</p>
              </div>
              <figure className="grid gap-4">
                <figcaption className="text-lg">Rupees for one US dollar. On {day(latest.date)}: <strong className="figures">₹{latest.inr.toFixed(2)}</strong></figcaption>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={rates} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                      <CartesianGrid vertical={false} stroke="#edf3f1" strokeOpacity={0.14} />
                      <XAxis dataKey="date" tickFormatter={(d) => day(d, { month: 'short', year: '2-digit' })} minTickGap={56} tickLine={false} axisLine={false} tick={{ fill: '#a9c0c4', fontSize: 14 }} />
                      <YAxis domain={[(min) => Math.floor(min), (max) => Math.ceil(max)]} width={44} tickLine={false} axisLine={false} tick={{ fill: '#a9c0c4', fontSize: 14 }} />
                      <Tooltip content={<Tip />} cursor={{ stroke: '#a9c0c4' }} />
                      <Line dataKey="inr" stroke="#ff6a2b" strokeWidth={2} dot={false} activeDot={{ r: 5, stroke: '#0e2229', strokeWidth: 2 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <details><summary className="min-h-11 content-center underline underline-offset-4">Show the rates as a table</summary>
                  <table className="w-full max-w-sm figures"><thead><tr className="text-left"><th className="py-2">Date</th><th>Rupees per dollar</th></tr></thead><tbody>{monthly.map((r) => <tr key={r.date} className="border-t border-foam/20"><td className="py-2">{day(r.date)}</td><td>{r.inr.toFixed(2)}</td></tr>)}</tbody></table>
                </details>
              </figure>
            </div>
          ) : ratesStatus === 'failed' ? (
            <div role="alert" className="grid gap-4 justify-items-start"><p className="lead">The exchange rates did not load.</p><button type="button" className="btn" onClick={() => dispatch(fetchRates())}>Try again</button></div>
          ) : <p role="status" className="lead">Loading exchange rates…</p>}
        </div>
      </section>

      <section className="band">
        <div className="wrap grid gap-12 lg:grid-cols-[1fr_1.5fr]">
          <div className="grid gap-4 content-start"><h2 className="display d-lg">The rules in short</h2><p className="text-mute">General information, not legal or tax advice. Check with your bank and a tax adviser.</p></div>
          <dl>{RULES.map((r) => <div key={r.q} className="py-6 border-t border-line grid gap-2"><dt className="display d-md">{r.q}</dt><dd className="lead text-mute">{r.a}</dd></div>)}</dl>
        </div>
      </section>

      <section className="band border-t border-line">
        <div className="wrap grid gap-12 lg:grid-cols-[1fr_1.5fr]">
          <div className="grid gap-5 content-start"><h2 className="display d-lg">Ask from anywhere</h2><p className="lead text-mute">Tell us your country, and we will suggest a call time that suits your day.</p></div>
          <EnquiryForm type="nri" topic="General NRI consultation" cityLabel="Country (optional)" />
        </div>
      </section>
    </Page>
  );
};

export default NRI;
