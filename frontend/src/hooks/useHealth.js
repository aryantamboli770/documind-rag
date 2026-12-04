import { useCallback, useEffect, useState } from 'react';
import { getHealth } from '../api/client';

const POLL_INTERVAL_MS = 15000;

export function useHealth() {
  const [online, setOnline] = useState(true);
  const [checking, setChecking] = useState(true);
  const [pod, setPod] = useState('');
  const [model, setModel] = useState('');

  const updatePod = useCallback((servedBy) => {
    if (servedBy) {
      setPod(servedBy);
    }
  }, []);

  const checkHealth = useCallback(async () => {
    try {
      const data = await getHealth();
      setOnline(data?.status === 'healthy');
      if (data?.pod) setPod(data.pod);
      if (data?.model) setModel(data.model);
    } catch {
      setOnline(false);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    checkHealth();
    const id = setInterval(checkHealth, POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [checkHealth]);

  return {
    online,
    checking,
    pod,
    model,
    updatePod,
    checkHealth,
  };
}
