import { useCallback, useEffect, useState } from "react";
import { useFilters } from "../context/FilterContext";

export function useApiData(fetcher, extraDeps = []) {
  const { range, startDate, endDate, refreshTick, getQueryParams } = useFilters();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = getQueryParams();
      const result = await fetcher(params);
      setData(result);
    } catch (err) {
      setError(err.message || "Failed to load data");
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range, startDate, endDate, refreshTick, ...extraDeps]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, loading, error, reload: load };
}
