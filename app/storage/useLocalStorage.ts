import { useCallback, useEffect, useRef, useState } from "react";

interface Options<T> {
  // Transform/validate the raw parsed JSON before use (e.g. version migration,
  // reviving Date fields). Runs on every read from storage.
  migrate?: (raw: unknown) => T;
}

function readStorage<T>(key: string, fallback: T, migrate?: (raw: unknown) => T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    const parsed = JSON.parse(raw);
    return migrate ? migrate(parsed) : (parsed as T);
  } catch {
    return fallback;
  }
}

// Generic, SPA-safe localStorage-backed state. The value is JSON-serialized;
// pass `migrate` to upgrade/validate older payloads on read. Updates are written
// back to localStorage and synced across tabs via the `storage` event.
export function useLocalStorage<T>(
  key: string,
  initial: T,
  options: Options<T> = {},
): [T, (value: T | ((prev: T) => T)) => void] {
  const migrateRef = useRef(options.migrate);
  migrateRef.current = options.migrate;

  const [value, setValue] = useState<T>(() => readStorage(key, initial, migrateRef.current));

  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const resolved = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
        try {
          window.localStorage.setItem(key, JSON.stringify(resolved));
        } catch {
          // Storage full or unavailable — keep in-memory state regardless.
        }
        return resolved;
      });
    },
    [key],
  );

  // Keep multiple tabs in sync.
  useEffect(() => {
    function onStorage(e: StorageEvent) {
      if (e.key !== key) return;
      setValue(readStorage(key, initial, migrateRef.current));
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
    // `initial` is only used as a fallback; intentionally not re-subscribing on it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return [value, set];
}
