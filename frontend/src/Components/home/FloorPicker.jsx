import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { holdFloor, releaseFloor } from '../../store/liveSlice';
import { openEnquiryModal } from '../../store/enquirySlice';
import { FLOORS, FIRST_HOME_FLOOR, floorBase, horizonKm } from '../../scene/tower-data';

const Countdown = ({ until }) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  const left = Math.max(0, Math.round((until - now) / 1000));
  return <span className="figures">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span>;
};

export const FloorPicker = ({ floor, setFloor }) => {
  const dispatch = useDispatch();
  const { holds, mine } = useSelector((state) => state.live);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null); // { floor, text }
  const until = holds[floor]; const isMine = Boolean(mine[floor]);

  const run = async (action) => {
    setBusy(true); setError(null);
    try { await dispatch(action).unwrap(); } catch (err) { setError({ floor, text: String(err) }); } finally { setBusy(false); }
  };

  return (
    <>
      <h2 className="display d-xl">Floor <span className="figures text-boat">{floor}</span></h2>
      <dl className="flex gap-10">
        <div><dt>Height</dt><dd className="figures text-3xl">{Math.round(floorBase(floor))} m</dd></div>
        <div><dt>Sea horizon</dt><dd className="figures text-3xl">{Math.round(horizonKm(floor))} km away</dd></div>
      </dl>
      <label className="grid max-w-[34rem]">Click the tower, or slide to a floor
        <input type="range" className="slider" min={FIRST_HOME_FLOOR} max={FLOORS} value={floor} onChange={(e) => setFloor(Number(e.target.value))} />
      </label>
      <div className="flex flex-wrap gap-3">
        {!until && <button type="button" className="btn" disabled={busy} onClick={() => run(holdFloor(floor))}>{busy ? 'Holding…' : `Hold floor ${floor} for 10 minutes`}</button>}
        {until && isMine && <button type="button" className="btn btn-line" disabled={busy} onClick={() => run(releaseFloor(floor))}>Release floor {floor}</button>}
        {until && !isMine && <button type="button" className="btn" disabled>Held by another visitor</button>}
        <button type="button" className="btn btn-line" onClick={() => dispatch(openEnquiryModal(`Nilaveen Sealine, floor ${floor}`))}>Ask about it</button>
      </div>
      <p role="status" className="min-h-[3.2em] max-w-[30rem]">
        {error?.floor === floor ? <span className="text-[#ffb59a]">{error.text}</span>
          : until ? <>{isMine ? 'You are holding this floor' : 'This floor is on hold'} for another <Countdown until={until} />.</>
            : 'Everyone on this page sees a hold the moment it happens. Try it in two windows.'}
      </p>
    </>
  );
};

export default FloorPicker;
