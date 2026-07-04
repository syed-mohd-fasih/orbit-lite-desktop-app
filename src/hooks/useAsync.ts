import { useEffect, useState } from "react";

export interface AsyncState<T> {
  data: T | undefined;
  loading: boolean;
  error: string | undefined;
}

// Runs an async loader once on mount (or when `deps` change) and tracks
// loading/error/data. Every data-backed page uses this so the loading and
// error handling stay consistent instead of being re-implemented per screen.
export function useAsync<T>(
  loader: () => Promise<T>,
  deps: unknown[] = [],
): AsyncState<T> {
  const [state, setState] = useState<AsyncState<T>>({
    data: undefined,
    loading: true,
    error: undefined,
  });

  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: undefined }));
    loader()
      .then((data) => alive && setState({ data, loading: false, error: undefined }))
      .catch((e) =>
        alive && setState({ data: undefined, loading: false, error: String(e) }),
      );
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return state;
}
