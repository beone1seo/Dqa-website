import { useCallback, useEffect, useState } from 'react';

import { profileApi } from '../../api/profile/index.js';
import { useAuth } from '../../context/auth/auth-context.js';

export function useProfile() {
  const { updateUser } = useAuth();
  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    profileApi
      .get()
      .then((data) => {
        if (!active) return;
        setState({ status: 'ready', data, error: null });
        updateUser(data.user);
      })
      .catch((error) => active && setState({ status: 'error', data: null, error }));
    return () => {
      active = false;
    };
  }, [attempt, updateUser]);

  const retry = useCallback(() => {
    setState({ status: 'loading', data: null, error: null });
    setAttempt((n) => n + 1);
  }, []);

  const save = useCallback(
    async (changes) => {
      const data = await profileApi.update(changes);
      setState({ status: 'ready', data, error: null });
      updateUser(data.user);
      return data;
    },
    [updateUser],
  );

  return { ...state, retry, save };
}
