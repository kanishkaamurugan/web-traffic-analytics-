import { createContext, useCallback, useContext, useState } from "react";

const FilterContext = createContext(null);

function formatDateInput(d) {
  return d.toISOString().slice(0, 10);
}

export function FilterProvider({ children }) {
  const today = new Date();
  const thirtyDaysAgo = new Date(today);
  thirtyDaysAgo.setDate(today.getDate() - 29);

  const [range, setRange] = useState("30d");
  const [startDate, setStartDate] = useState(formatDateInput(thirtyDaysAgo));
  const [endDate, setEndDate] = useState(formatDateInput(today));
  const [searchQuery, setSearchQuery] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);
  const [lastRefreshed, setLastRefreshed] = useState(new Date());

  const triggerRefresh = useCallback(() => {
    setRefreshTick((t) => t + 1);
    setLastRefreshed(new Date());
  }, []);

  const getQueryParams = useCallback(() => {
    if (range === "custom") {
      return { range: "custom", start_date: startDate, end_date: endDate };
    }
    return { range };
  }, [range, startDate, endDate]);

  return (
    <FilterContext.Provider
      value={{
        range,
        setRange,
        startDate,
        setStartDate,
        endDate,
        setEndDate,
        searchQuery,
        setSearchQuery,
        refreshTick,
        triggerRefresh,
        lastRefreshed,
        getQueryParams,
      }}
    >
      {children}
    </FilterContext.Provider>
  );
}

export function useFilters() {
  const ctx = useContext(FilterContext);
  if (!ctx) throw new Error("useFilters must be used within FilterProvider");
  return ctx;
}
