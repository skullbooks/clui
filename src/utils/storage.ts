/** Texts in `localStorage` that components can follow with `useSyncExternalStore`, also when another window changes them */
const listeners = new Set<() => void>();

export const readText = (key: string) => localStorage.getItem(key);

export function writeText(key: string, text: string | null) {
  if (text === null) localStorage.removeItem(key);
  else localStorage.setItem(key, text);
  listeners.forEach(listener => listener());
}

export function subscribeStorage(listener: () => void) {
  listeners.add(listener);
  // sent by the browser when another window changes something
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}
