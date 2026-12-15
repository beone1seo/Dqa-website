import { useState } from 'react';

export function useAsyncTask(task) {
  const [pending, setPending] = useState(false);

  const run = async (...args) => {
    if (pending) return;
    setPending(true);
    try {
      await task(...args);
    } finally {
      setPending(false);
    }
  };

  return [run, pending];
}
