import { useCallback, useEffect, useRef, useState } from 'react';

const api = '/api/monitoring';
const pollIntervalMs = 5000;

export function useMonitoring() {
  const activeRequest = useRef(null);
  const [snapshot, setSnapshot] = useState(null);
  const [requestType, setRequestType] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(async (method = 'GET') => {
    if (activeRequest.current) return;

    const controller = new AbortController();
    activeRequest.current = controller;
    setRequestType(method);
    try {
      const response = await fetch(method === 'POST' ? `${api}/refresh` : api, {
        method,
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const next = await response.json();
      if (controller.signal.aborted) return;

      setSnapshot(next);
      setError(null);
    } catch {
      if (!controller.signal.aborted) {
        setError(method === 'POST' ? 'Refresh failed.' : 'Backend unavailable.');
      }
    } finally {
      if (activeRequest.current === controller) {
        activeRequest.current = null;
        setRequestType(null);
      }
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, pollIntervalMs);
    return () => {
      clearInterval(timer);
      activeRequest.current?.abort();
      activeRequest.current = null;
    };
  }, [load]);

  return { snapshot, requestType, error, refresh: () => load('POST') };
}
