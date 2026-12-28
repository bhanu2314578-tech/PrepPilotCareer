import { useEffect, useState } from 'react';

export interface CurrentTime {
  date: string; // yyyy-MM-dd
  minutes: number; // minutes from midnight
}

function read(): CurrentTime {
  const now = new Date();
  const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return { date, minutes: now.getHours() * 60 + now.getMinutes() };
}

/** Ticks once per minute so views can draw a live "current time" line. */
export function useCurrentTime(): CurrentTime {
  const [time, setTime] = useState<CurrentTime>(() => read());
  useEffect(() => {
    const id = setInterval(() => setTime(read()), 60000);
    return () => clearInterval(id);
  }, []);
  return time;
}
