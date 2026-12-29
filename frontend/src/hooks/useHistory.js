import { useCallback, useState } from 'react';

const STORAGE_KEY = 'cinesense-history';
const MAX_ITEMS = 10;

function readInitial() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.slice(0, MAX_ITEMS) : [];
  } catch {
    return [];
  }
}

export function useHistory() {
  const [history, setHistory] = useState(readInitial);

  const addEntry = useCallback((entry) => {
    setHistory((prev) => {
      const next = [entry, ...prev].slice(0, MAX_ITEMS);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }, []);

  return { history, addEntry, clearHistory };
}
