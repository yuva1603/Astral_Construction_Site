import { useEffect, useState } from 'react';

// The free API host sleeps when idle, so the first request can take a while.
export const SlowNotice = () => {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 3000);
    return () => clearTimeout(timer);
  }, []);

  if (!slow) return null;
  return (
    <p role="status" className="text-center text-text-muted text-xs font-semibold my-6">
      The demo server is waking up. This can take up to a minute.
    </p>
  );
};

export default SlowNotice;
