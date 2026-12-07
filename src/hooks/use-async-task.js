import { useState } from 'react';

/**
 * Runs an async task and tracks whether it is in progress. A second call while the task is
 * pending is ignored, so a slow request cannot be started twice.
 */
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
