import { useCallback, useEffect, useState } from 'react';
import { getIdentity, setIdentity } from './identity';

export function useIdentity() {
  const [identity, setIdentityState] = useState(getIdentity);

  useEffect(() => {
    const handler = (e) => setIdentityState(e.detail);
    window.addEventListener('identity-change', handler);
    return () => window.removeEventListener('identity-change', handler);
  }, []);

  const update = useCallback((patch) => {
    setIdentityState((prev) => {
      const next = { ...prev, ...patch };
      setIdentity(next);
      return next;
    });
  }, []);

  return [identity, update];
}
