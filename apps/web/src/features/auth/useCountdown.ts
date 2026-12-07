import { useCallback, useEffect, useState } from 'react';

/** Hitung mundur detik. `restart(n)` mulai lagi. Tanpa setInterval: satu setTimeout per detik. */
export function useCountdown(initial = 0): [number, (seconds: number) => void] {
  const [left, setLeft] = useState(initial);
  useEffect(() => {
    if (left <= 0) return;
    const id = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);
  const restart = useCallback((seconds: number) => setLeft(seconds), []);
  return [left, restart];
}
