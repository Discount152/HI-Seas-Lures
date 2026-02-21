import { useCallback, useEffect, useState } from "react";

export type UseBoFetchOptions<T> = {
  fetcher: () => Promise<{ status: number; data: T | null }>;
  enabled?: boolean;
  onSuccess?: (data: T) => void;
};

export type UseBoFetchResult<T> = {
  data: T | null;
  isLoading: boolean;
  error: boolean;
  refetch: () => void;
};

/**
 * Shared hook for backoffice API fetches with loading, error, and retry.
 * Use for KPI cards and other dashboard data. Does not cache across mounts.
 */
export function useBoFetch<T>({
  fetcher,
  enabled = true,
}: UseBoFetchOptions<T>): UseBoFetchResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);

  const refetch = useCallback(() => {
    setIsLoading(true);
    setError(false);
    fetcher()
      .then(({ status, data: resData }) => {
        if (status === 200 && resData != null) {
          setData(resData);
          setError(false);
        } else {
          setError(true);
        }
        setIsLoading(false);
      })
      .catch(() => {
        setError(true);
        setIsLoading(false);
      });
  }, [fetcher]);

  useEffect(() => {
    if (!enabled) {
      queueMicrotask(() => setIsLoading(false));
      return;
    }
    let alive = true;
    queueMicrotask(() => {
      if (alive) {
        setIsLoading(true);
        setError(false);
      }
    });
    fetcher()
      .then(({ status, data: resData }) => {
        if (!alive) return;
        if (status === 200 && resData != null) {
          setData(resData);
          setError(false);
        } else {
          setError(true);
        }
        setIsLoading(false);
      })
      .catch(() => {
        if (!alive) return;
        setError(true);
        setIsLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [fetcher, enabled]);

  return { data, isLoading, error, refetch };
}
