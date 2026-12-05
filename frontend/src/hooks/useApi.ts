import { useCallback, useEffect, useState } from "react";
import { api, errorText } from "../api/client.ts";

type Result<T> = { path: string; version: number; data?: T; error?: string };

/**
 * Loads `path` with GET and loads it again when the path changes.
 * Pass null to skip loading. `reload()` fetches the same path again and keeps
 * showing the old data until the new response arrives.
 */
export function useApi<T>(path: string | null) {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState<Result<T> | null>(null);

  useEffect(() => {
    if (path === null) return;
    let cancelled = false;
    api<T>(path).then(
      (data) => {
        if (!cancelled) setResult({ path, version, data });
      },
      (error: unknown) => {
        if (!cancelled) setResult({ path, version, error: errorText(error) });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [path, version]);

  const reload = useCallback(() => setVersion((current) => current + 1), []);

  const samePath = path !== null && result?.path === path;
  const current = samePath && result.version === version;
  return {
    data: samePath ? result.data : undefined,
    error: current ? result.error : undefined,
    loading: path !== null && !current,
    reload,
  };
}
