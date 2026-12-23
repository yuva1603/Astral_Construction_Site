import { useSelector } from 'react-redux';

const LABELS = { live: 'Live', connecting: 'Connecting', offline: 'Reconnecting' };

export const LiveStatus = ({ status }) => {
  const shared = useSelector((state) => state.live.connection);
  const value = status || shared;
  return (
    <span role="status" className="inline-flex items-center gap-2 font-semibold">
      <span className={`size-2.5 rounded-full ${value === 'live' ? 'bg-[#4fd1a5]' : 'bg-[#ffd166] animate-pulse'}`} aria-hidden="true" />
      {LABELS[value]}
    </span>
  );
};

export default LiveStatus;
